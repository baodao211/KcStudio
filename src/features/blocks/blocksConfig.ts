export const kcbotConfig = {
  header: "kmotor.h",
  motorInstance: "motor",
  leftMotorChannel: 0,
  rightMotorChannel: 1,
  motorSpeedMin: -255,
  motorSpeedMax: 255,
  statusLedPin: 13,
  serialBaudRate: 9600,
  boardFqbn: "arduino:avr:uno",
  servoPins: [9],
  ultrasonicPins: { trig: 11, echo: 12 },
} as const;

export const digitalPinOptions = Array.from({ length: 14 }, (_, pin) => [String(pin), String(pin)] as [string, string]);
