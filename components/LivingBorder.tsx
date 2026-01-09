import React, { useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const vertexShaderSource = `
attribute vec4 position;
varying vec2 vUv;

void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = position;
}
`;

// Organic animated line shader
const fragmentShaderSource = `
precision highp float;

uniform float uTime;

varying vec2 vUv;

// Simple noise
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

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

// Layered noise for organic movement
float fbm(vec2 p) {
  float value = 0.0;
  value += 0.5 * noise(p);
  value += 0.25 * noise(p * 2.0);
  return value;
}

void main() {
  // UV coordinates - x is horizontal position, y is vertical
  float x = vUv.x;
  float y = vUv.y;

  // Very slow time for subtle movement
  float time = uTime * 0.3;

  // Create organic wave displacement
  // Multiple waves at different frequencies for natural look
  float wave1 = sin(x * 8.0 + time * 1.2) * 0.15;
  float wave2 = sin(x * 12.0 - time * 0.8) * 0.08;
  float wave3 = sin(x * 20.0 + time * 1.5) * 0.04;

  // Add noise-based displacement for organic feel
  float noiseDisp = fbm(vec2(x * 3.0 + time * 0.5, time * 0.3)) * 0.12;

  // Combine all displacements
  float totalDisp = wave1 + wave2 + wave3 + noiseDisp;

  // Center line position (0.5 = middle of the height)
  float lineCenter = 0.5 + totalDisp;

  // Distance from the animated line center
  float dist = abs(y - lineCenter);

  // Create the line with soft edges
  float lineThickness = 0.08;
  float line = smoothstep(lineThickness, lineThickness * 0.2, dist);

  // Subtle glow around the line
  float glow = smoothstep(0.25, 0.0, dist) * 0.3;

  float alpha = line + glow;

  // Color - matches Brand.border gray
  vec3 color = vec3(0.15); // #262626 approximate

  // Subtle brightness variation along the line
  float brightness = 0.85 + 0.15 * sin(x * 6.0 + time * 0.5);
  color *= brightness;

  // Fade out at edges for seamless look
  float edgeFade = smoothstep(0.0, 0.05, x) * smoothstep(1.0, 0.95, x);
  alpha *= edgeFade;

  alpha = clamp(alpha, 0.0, 1.0);

  gl_FragColor = vec4(color * alpha, alpha);
}
`;

interface LivingBorderProps {
  height?: number;
}

export default function LivingBorder({ height = 8 }: LivingBorderProps) {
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
    <View style={[styles.container, { height }]}>
      <GLView
        style={{ width: SCREEN_WIDTH, height }}
        onContextCreate={onContextCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
