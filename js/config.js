/* Doorgeefservers waarlangs de spelers elkaar vinden (MQTT over beveiligde websockets).
 * Dit zijn gratis openbare servers; het spel gebruikt ze allemaal tegelijk, dus zolang
 * er een werkt kun je spelen. Heb je een eigen MQTT-server? Zet het adres hier neer. */
window.LUDO_CONFIG = {
  servers: [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ],
  prefix: 'ludo-kasteel/v1'
};
