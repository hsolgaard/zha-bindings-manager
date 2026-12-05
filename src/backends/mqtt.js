// Talks to Zigbee2MQTT through Home Assistant's own MQTT connection, so
// nothing else needs installing: subscribe over HA's websocket
// ("mqtt/subscribe", the same call HA's MQTT settings page uses to listen
// to a topic) and publish with the mqtt.publish action. Both need an admin
// user, as does this card.
//
// Zigbee2MQTT answers every bridge/request/<x> on bridge/response/<x> and
// echoes a "transaction" field, which is how a reply is matched to its
// request when several are in flight.

let counter = 0;
const nextTransaction = () => `znm-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export class MqttBridge {
  constructor(hass, baseTopic = "zigbee2mqtt") {
    this.hass = hass;
    this.base = String(baseTopic || "zigbee2mqtt").replace(/\/+$/, "");
  }

  async _subscribe(topic, onMessage) {
    if (!this.hass || !this.hass.connection) throw new Error("Home Assistant connection not ready.");
    return this.hass.connection.subscribeMessage((msg) => onMessage(msg), { type: "mqtt/subscribe", topic });
  }

  static parse(payload) {
    if (payload == null || payload === "") return null;
    if (typeof payload !== "string") return payload;
    try {
      return JSON.parse(payload);
    } catch (e) {
      return payload;
    }
  }

  /** The current value of a retained topic, such as bridge/devices. */
  async retained(suffix, timeoutMs = 8000) {
    const topic = `${this.base}/${suffix}`;
    let unsub = null;
    try {
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error(`Nothing on ${topic} within ${Math.round(timeoutMs / 1000)} s. Is Zigbee2MQTT running, and is its base topic "${this.base}"?`)),
          timeoutMs
        );
        this._subscribe(topic, (msg) => {
          clearTimeout(timer);
          resolve(MqttBridge.parse(msg.payload));
        })
          .then((u) => (unsub = u))
          .catch((err) => {
            clearTimeout(timer);
            reject(err);
          });
      });
    } finally {
      if (unsub) Promise.resolve(unsub()).catch(() => {});
    }
  }

  /** One standing subscription to every bridge reply. Home Assistant
   *  passes new MQTT subscriptions to the broker after a short delay, so a
   *  reply that comes back quickly can arrive before a fresh subscription
   *  is live and be lost. Listening once, and confirming the line is open
   *  with Zigbee2MQTT's health check before the first real request, avoids
   *  that. */
  async _ensureResponses() {
    if (this._responses) return this._responses;
    this._pending = new Map();
    this._responses = (async () => {
      await this._subscribe(`${this.base}/bridge/response/#`, (msg) => {
        const body = MqttBridge.parse(msg.payload);
        const done = body && this._pending.get(body.transaction);
        if (done) done(body);
      });
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        try {
          await this._send("health_check", {}, 700);
          return true;
        } catch (e) {
          // Not live yet: ask again.
        }
      }
      return true;
    })().catch((err) => {
      this._responses = null;
      throw err;
    });
    return this._responses;
  }

  _send(suffix, payload, timeoutMs) {
    const transaction = nextTransaction();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this._pending.delete(transaction);
        reject(new Error(`Zigbee2MQTT didn't answer ${suffix} within ${Math.round(timeoutMs / 1000)} s.`));
      }, timeoutMs);
      this._pending.set(transaction, (body) => {
        clearTimeout(timer);
        this._pending.delete(transaction);
        resolve(body);
      });
      Promise.resolve(
        this.hass.callService("mqtt", "publish", {
          topic: `${this.base}/bridge/request/${suffix}`,
          payload: JSON.stringify({ ...payload, transaction }),
        })
      ).catch((err) => {
        clearTimeout(timer);
        this._pending.delete(transaction);
        reject(err);
      });
    });
  }

  /** Sends bridge/request/<suffix> and resolves with the reply's data.
   *  Rejects with Zigbee2MQTT's own error text when status is "error". */
  async request(suffix, payload = {}, timeoutMs = 30000) {
    await this._ensureResponses();
    const reply = await this._send(suffix, payload, timeoutMs);
    if (reply.status !== "ok") throw new Error(reply.error || `Zigbee2MQTT reported an error for ${suffix}.`);
    return reply.data;
  }
}
