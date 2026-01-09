import React, { useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';

const vertexShaderSource = `
attribute vec4 position;
varying vec2 vUv;

void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = position;
}
`;

// Simplified fragment shader - single thin ring, minimal noise, slow breathing
const fragmentShaderSource = `
precision highp float;

uniform float uTime;

varying vec2 vUv;

// Simple hash for noise
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

// Simple gradient noise
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Minimal fbm - just 2 octaves for subtle variation
float fbm(vec2 p) {
  float value = 0.0;
  value += 0.5 * noise(p);
  value += 0.25 * noise(p * 2.0);
  return value;
}

// Seamless circular noise
float circularNoise(float angle, float noiseScale, float timeOffset) {
  vec2 circlePos = vec2(cos(angle), sin(angle)) * noiseScale;
  return fbm(circlePos + timeOffset);
}

void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  float radius = length(uv);
  float angle = atan(uv.y, uv.x);

  // Very slow time - 3-4 second breathing cycle
  float time = uTime * 0.15;

  // Gentle breathing - very subtle size change
  float breathe = sin(uTime * 0.4) * 0.008;

  // Base ring radius
  float baseRadius = 0.55 + breathe;

  // Minimal distortion - just subtle organic variation
  float angularNoise = circularNoise(angle, 1.5, time);
  float distortion = angularNoise * 0.025;

  float distortedRadius = baseRadius + distortion;
  float dist = abs(radius - distortedRadius);

  // Single thin ring - no fill, no extra layers
  float ringThickness = 0.012;
  float ring = smoothstep(ringThickness * 1.2, ringThickness * 0.3, dist);

  // Minimal soft glow - very subtle
  float glow = smoothstep(0.08, 0.0, dist) * 0.15;

  float alpha = ring + glow;

  // Single dark gray color - matches Brand.text (#262626)
  vec3 color = vec3(0.15);

  // Subtle brightness variation for dimension
  float brightnessVar = 0.92 + 0.08 * sin(angle * 2.0 + uTime * 0.2);
  color *= brightnessVar;

  alpha = clamp(alpha, 0.0, 1.0);

  gl_FragColor = vec4(color * alpha, alpha);
}
`;

interface OrbMinimalProps {
  size?: number;
}

export default function OrbMinimal({ size = 56 }: OrbMinimalProps) {
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const startTimeRef = useRef(Date.now());
  const animationFrameRef = useRef<number | undefined>(undefined);

  const onContextCreate = useCallback((gl: ExpoWebGLRenderingContext) => {
    glRef.current = gl;

    // Create vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
      return;
    }

    // Create fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
      return;
    }

    // Create and link program
    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);
    programRef.current = program;

    // Set up geometry
    const vertices = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
       1,  1,
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    // Enable blending
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Render loop
    const render = () => {
      if (!glRef.current || !programRef.current) return;

      const currentGl = glRef.current;
      const currentProgram = programRef.current;

      currentGl.viewport(0, 0, currentGl.drawingBufferWidth, currentGl.drawingBufferHeight);
      currentGl.clearColor(0, 0, 0, 0);
      currentGl.clear(currentGl.COLOR_BUFFER_BIT);

      const timeLocation = currentGl.getUniformLocation(currentProgram, 'uTime');
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      currentGl.uniform1f(timeLocation, elapsed);

      currentGl.drawArrays(currentGl.TRIANGLE_STRIP, 0, 4);
      currentGl.endFrameEXP();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();
  }, []);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <GLView
        style={{ width: size, height: size }}
        onContextCreate={onContextCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
