import { Euler, Quaternion, Vector3, MathUtils } from 'three'

const screenAxis = new Vector3(0, 0, 1)
const cameraBase = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)

export function cameraOrientation(alpha: number, beta: number, gamma: number, screenAngle: number) {
  const { degToRad } = MathUtils
  return new Quaternion()
    .setFromEuler(new Euler(degToRad(beta), degToRad(alpha), -degToRad(gamma), 'YXZ'))
    .multiply(cameraBase)
    .multiply(new Quaternion().setFromAxisAngle(screenAxis, -degToRad(screenAngle)))
}

export function relativeAim(origin: Quaternion, current: Quaternion) {
  return new Euler().setFromQuaternion(origin.clone().invert().multiply(current), 'YXZ')
}
