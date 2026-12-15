attribute vec3 aPosition;
attribute vec3 aTangent;
attribute vec3 aBitangent;
attribute vec3 aNormal;
attribute vec2 aScale;
attribute float aRotation;
attribute vec4 aUvRect;
attribute vec3 aColor;
attribute float aOpacity;
attribute float aComponentId;

uniform int uOrientationMode; // 0 = surface-aligned, 1 = camera-readable

varying vec2 vUv;
varying vec3 vColor;
varying float vOpacity;
varying vec3 vNormal;

void main() {
  float c = cos(aRotation);
  float s = sin(aRotation);

  vec3 rightVec;
  vec3 upVec;

  if (uOrientationMode == 1) {
    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    rightVec = camRight * c + camUp * s;
    upVec    = -camRight * s + camUp * c;
  } else {
    rightVec = normalize(aTangent * c + aBitangent * s);
    upVec    = normalize(-aTangent * s + aBitangent * c);
  }

  vec3 localOffset =
    rightVec * (position.x * aScale.x) +
    upVec    * (position.y * aScale.y);

  vec3 worldPos = aPosition + localOffset;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);

  vUv = aUvRect.xy + uv * aUvRect.zw;
  vColor = aColor;
  vOpacity = aOpacity;
  vNormal = aNormal;
}
