uniform float uLocalProgress;
uniform float uAssembleProgress; // 0 = scattered in space, 1 = landed in bud
uniform vec3 uScatterOffset;
uniform float uLength;
uniform float uWidth;
uniform float uCurvatureStart;
uniform float uCurvatureEnd;
uniform float uCupStart;
uniform float uCupEnd;
uniform float uCurlStart;
uniform float uCurlEnd;
uniform float uDeformation;
uniform float uPhase1;
uniform float uPhase2;
uniform float uAsym;
uniform float uRuffleFreq;
uniform float uTwistAmount;

varying vec2 vUv;

vec3 evalDeformedPetal(float u, float v, float p) {
  float curvature = mix(uCurvatureStart, uCurvatureEnd, p);
  float cupDepth  = mix(uCupStart, uCupEnd, p);
  float tipCurl   = mix(uCurlStart, uCurlEnd, p);

  float baseProfile = 0.14 + 0.86 * pow(sin(3.14159265 * pow(max(u, 0.0001), 0.62)), 0.72);
  float edgeWave =
    sin(u * 3.1 + uPhase1) * uDeformation * pow(u, 1.1) +
    cos(v * 2.8 + uPhase2) * uDeformation * 0.5 * u;

  float halfW = uWidth * 0.5 * baseProfile * (1.0 + edgeWave + uAsym * v * u);
  float x = halfW * v;
  float y = uLength * (u - 0.1 * pow(u, 2.4));

  float archZ = curvature * pow(max(0.0, sin(3.14159265 * u * 0.85)), 1.3);
  float uCentered = 2.0 * u - 1.0;
  float pringlesSaddle =
    cupDepth * (0.45 * (1.0 - v * v) - 0.38 * (1.0 - uCentered * uCentered)) * sin(3.14159265 * u);
  float curlT = max(0.0, u - 0.68) / 0.32;
  float outerTipCurl = tipCurl * (curlT * curlT);
  float laysWave =
    sin(u * 3.14159265 * 3.5 + uPhase1) * uDeformation * 1.15 * sin(3.14159265 * u) +
    sin(v * uRuffleFreq + uPhase2) * uDeformation * 0.9 * pow(u, 1.8);

  float z = archZ + pringlesSaddle + outerTipCurl + laysWave;

  // Subtle organic twist during unfolding
  float twist = uTwistAmount * u * sin(p * 3.14159265);
  float ct = cos(twist);
  float st = sin(twist);
  float rx = x * ct - z * st;
  float rz = x * st + z * ct;

  return vec3(rx, y, rz);
}

void main() {
  float u = uv.y;
  float v = uv.x * 2.0 - 1.0;

  vec3 deformed = evalDeformedPetal(u, v, uLocalProgress);

  // Direct scatter -> bud assembly along a curved spiral arc (no pop/cross-fade)
  float ease = 1.0 - pow(1.0 - clamp(uAssembleProgress, 0.0, 1.0), 3.0);
  float swirl = (1.0 - ease) * 2.2;
  float cs = cos(swirl);
  float sn = sin(swirl);
  vec3 swirledOffset = vec3(
    uScatterOffset.x * cs - uScatterOffset.z * sn,
    uScatterOffset.y,
    uScatterOffset.x * sn + uScatterOffset.z * cs
  );
  vec3 arcLift = normalize(vec3(deformed.x + uScatterOffset.x, 0.4, deformed.z + uScatterOffset.z) + vec3(0.001))
    * sin(ease * 3.14159265) * 0.9;

  vec3 finalPos = deformed + swirledOffset * (1.0 - ease) + arcLift * (1.0 - ease * 0.5);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  vUv = uv;
}
