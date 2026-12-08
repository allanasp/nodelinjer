/**
 * Five staff lines drawn in a fragment shader. Each line has its own
 * frequency band, so the music bends it. `u_morph` turns the staff into the
 * grooves of a record: the same five lines, measured in polar coordinates.
 * WebGL 1 and GLSL ES 1.0, so it runs on old phones too.
 */

export const vertexSource = /* glsl */ `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const fragmentSource = /* glsl */ `
precision highp float;

uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_spin;
uniform float u_morph;
/* Where the record sits and how big it is, so text stays readable on every screen */
uniform vec2 u_center;
uniform float u_scale;
uniform float u_bands[5];
uniform vec3 u_notes[8];

const vec3 INK = vec3(0.95, 0.93, 0.88);
const vec3 NOTE = vec3(0.42, 0.6, 1.0);
const vec3 LABEL = vec3(0.08, 0.31, 0.67);
const float TAU = 6.2831853;

/* Where line i sits on the staff at x, with the music bending it */
float staffY(float i, float x, float band, float halfW) {
  /* The staff sits in the lower part of the screen, below the text */
  float off = (i - 2.0) * 0.07 - 0.27;
  float amp = 0.006 + band * 0.045;
  float fade = smoothstep(halfW, halfW * 0.35, abs(x));
  return off + amp * sin(x * 7.0 + u_time * 1.3 + i * 0.9) * fade;
}

/* The radius of groove i at angle th */
float grooveR(float i, float th, float band) {
  float base = 0.15 + i * 0.05;
  return base + (0.003 + band * 0.022) * sin(th * 6.0 + u_time * 2.0 + i);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float halfW = 0.5 * u_res.x / u_res.y;
  float m = smoothstep(0.0, 1.0, u_morph);
  float px = u_dpr / u_res.y;

  vec2 rv = (uv - u_center * m) / mix(1.0, u_scale, m);
  float r = length(rv);
  float th = atan(rv.y, rv.x) - u_spin;

  vec3 col = vec3(0.035, 0.034, 0.03);
  /* A faint pool of light behind the lines */
  col += vec3(0.05, 0.05, 0.045) * smoothstep(0.9, 0.0, length(uv * vec2(0.6, 1.0)));

  for (int k = 0; k < 5; k++) {
    float i = float(k);
    float band = u_bands[k];
    float dS = abs(uv.y - staffY(i, uv.x, band, halfW));
    float dR = abs(r - grooveR(i, th, band));
    float d = mix(dS, dR, m);
    float core = smoothstep(1.6 * mix(px, px / u_scale, m), 0.0, d);
    float glow = exp(-d * d / (0.0002 + band * 0.0009)) * (0.08 + band * 0.38);
    col += INK * (core * 0.85 + glow);
  }

  /* The label in the middle of the record, and the spindle hole */
  float rpx = px / u_scale;
  float label = smoothstep(0.102 + rpx, 0.1, r) * m;
  col = mix(col, LABEL, label);
  col = mix(col, vec3(0.02), smoothstep(0.012 + rpx, 0.01, r) * m);

  /* Notes travel along their line, or around their groove */
  for (int n = 0; n < 8; n++) {
    vec3 note = u_notes[n];
    float a = note.z;
    if (a > 0.001) {
      float i = note.y;
      /* GLSL ES 1.0 only indexes uniforms with loop counters, so look it up */
      float band = 0.0;
      for (int k = 0; k < 5; k++) {
        if (float(k) == i) band = u_bands[k];
      }
      float x = mix(-halfW * 0.85, halfW * 0.85, note.x);
      vec2 pS = vec2(x, staffY(i, x, band, halfW));
      float ang = note.x * TAU + u_spin;
      vec2 pR = grooveR(i, ang - u_spin, band) * vec2(cos(ang), sin(ang)) * u_scale + u_center;
      vec2 p = mix(pS, pR, m);
      float d = length(uv - p);
      col += NOTE * smoothstep(0.011 + px, 0.009, d) * a;
      col += NOTE * exp(-d * d / 0.0012) * 0.6 * a;
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
`;
