uniform sampler2D uAtlas;

varying vec2 vUv;
varying vec3 vColor;
varying float vOpacity;
varying vec3 vNormal;

void main() {
  vec4 tex = texture2D(uAtlas, vUv);
  float alpha = clamp(tex.a * 1.85, 0.0, 1.0) * vOpacity;
  if (alpha < 0.06) discard;

  // Directional shading so 3D petal curvature and inner folds remain distinct and luminous
  vec3 lightDir = normalize(vec3(0.45, 0.78, 0.55));
  float ndl = dot(normalize(vNormal), lightDir) * 0.5 + 0.5;
  float shade = mix(0.85, 1.48, ndl);

  gl_FragColor = vec4(vColor * tex.rgb * shade, alpha);
}
