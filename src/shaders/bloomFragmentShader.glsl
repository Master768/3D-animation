uniform sampler2D uTexture;
uniform float uRevealAlpha;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uTexture, vUv);
  float a = tex.a * uRevealAlpha;
  if (a < 0.14) discard;

  // Rich magenta/rose gradient + crisp highlight along the petal's typographic outline
  float edgeMask = max(
    max(smoothstep(0.06, 0.0, vUv.x), smoothstep(0.94, 1.0, vUv.x)),
    smoothstep(0.93, 1.0, vUv.y)
  );
  float baseShade = mix(0.88, 1.32, vUv.y) + edgeMask * 0.28;
  gl_FragColor = vec4(tex.rgb * baseShade, a);
}
