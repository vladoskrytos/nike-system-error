// The original scan's luminance separates polished ribs from brushed fabric.
float mask = texture2D(roughnessMap, vRoughnessMapUv).g;
float fabric = smoothstep(0.18, 0.32, mask) * (1.0 - smoothstep(0.43, 0.58, mask));
float roughnessFactor = roughness + fabric * 0.16 + 0.045 * mask;
diffuseColor.rgb *= mix(0.145, 0.98, smoothstep(0.14, 0.35, mask));


