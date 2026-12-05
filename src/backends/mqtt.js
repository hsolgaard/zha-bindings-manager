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

  /** Sends bridge/request/<suffix> and resolves with the reply's data.
   *  Rejects with Zigbee2MQTT's own error text when status is "error". */
  async request(suffix, payload = {}, timeoutMs = 30000) {
    const transaction = nextTransaction();
    const responseTopic = `${this.base}/bridge/response/${suffix}`;
    let unsub = null;
    try {
      const reply = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Zigbee2MQTT didn't answer ${suffix} within ${Math.round(timeoutMs / 1000)} s.`)), timeoutMs);
        this._subscribe(responseTopic, (msg) => {
          const body = MqttBridge.parse(msg.payload);
          if (!body || body.transaction !== transaction) return;
          clearTimeout(timer);
          resolve(body);
        })
          .then((u) => {
            unsub = u;
            return this.hass.callService("mqtt", "publish", {
              topic: `${this.base}/bridge/request/${suffix}`,
              payload: JSON.stringify({ ...payload, transaction }),
            });
          })
          .catch((err) => {
            clearTimeout(timer);
            reject(err);
          });
      });
      if (reply.status !== "ok") throw new Error(reply.error || `Zigbee2MQTT reported an error for ${suffix}.`);
      return reply.data;
    } finally {
      if (unsub) Promise.resolve(unsub()).catch(() => {});
    }
  }
}
