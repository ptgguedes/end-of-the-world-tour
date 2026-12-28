/* =====================================================================
   STILL — people of the background who hold one attitude: dockers far along a quay, the ground crew under an aeroplane, interpreters
   behind their glass, a bronze man on a column. They are the game's own models (models/npc), posed once and frozen into plain geometry:
   one draw for all who share a body and an attitude, no skeleton to run. Until the model is there, nobody is shown.
   STILL.put(parent, [{npc, f: a woman, v: variant, pose: {sh, shz, el, hip, knee}, head: [x, y], x, y, z, ry, s, mat}], {shadow})
   ===================================================================== */
const STILL = (() => {
  const REST = {sh:[-0.05, 0.05], shz:[-0.05, 0.05], el:[-0.2, -0.2], hip:[-0.02, 0.03], knee:[0.05, 0.06]};
  const POSE = {
    stand:REST,
    talk:{sh:[-0.1, -0.62], shz:[-0.04, 0.12], el:[-0.25, -1.15], hip:[-0.04, 0.03], knee:[0.06, 0.05]},
    point:{sh:[0.0, -1.5], shz:[-0.06, 0.18], el:[-0.2, -0.12], hip:[-0.05, 0.06], knee:[0.05, 0.08]},
    carry:{sh:[-0.62, -0.62], shz:[0.02, -0.02], el:[-1.0, -1.0], hip:[-0.18, 0.16], knee:[0.12, 0.2]},
    walk:{sh:[0.34, -0.38], shz:[-0.05, 0.05], el:[-0.45, -0.55], hip:[-0.42, 0.36], knee:[0.1, 0.42]},
    signal:{sh:[-0.1, -0.1], shz:[-2.5, 2.5], el:[-0.15, -0.15], hip:[0, 0], knee:[0.04, 0.04]},
    sit:{sh:[-0.6, -0.6], shz:[-0.08, 0.08], el:[-0.95, -0.95], hip:[-1.5, -1.5], knee:[1.45, 1.45]}};
  function bake(c, it, done) {
    const sk = c.glbSk, B = c.glb.B, G = sk.geometry, n = G.attributes.position.count, v = new THREE.Vector3(), P = new Float32Array(n * 3);
    c.pose = typeof it.pose === 'object' ? it.pose : POSE[it.pose || 'stand']; for (let i = 0; i < 50; i++) animChar(c, 0.05, 0, 'pose'); if (it.head && B.head) { B.head.rotation.x += it.head[0]; B.head.rotation.y += it.head[1]; }
    c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true); sk.skeleton.update();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(G.attributes.position, i); sk.boneTransform(i, v); v.applyMatrix4(sk.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', G.attributes.uv); if (G.index) g.setIndex(G.index); g.computeVertexNormals();
    { /* points split along a seam of the texture share one normal */ const N = g.attributes.normal, m = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2e3) + '_' + Math.round(P[i * 3 + 1] * 2e3) + '_' + Math.round(P[i * 3 + 2] * 2e3), o = m.get(k); if (o) o.push(i); else m.set(k, [i]); } m.forEach(L => { if (L.length < 2) return; v.set(0, 0, 0); for (const i of L) { v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); } v.normalize(); for (const i of L) N.setXYZ(i, v.x, v.y, v.z); }); }
    let mat = it.mat; if (!mat) { const M = c.glbT.mats[0]; mat = c.glbT.still || (c.glbT.still = new THREE.MeshToonMaterial({map:M.map, gradientMap:M.gradientMap, toneMapped:false})); mat.onBeforeCompile = c.glbT.ink || (() => {}); mat.customProgramCacheKey = () => 'npcStill'; }
    done(g, mat); }
  function put(parent, list, o = {}) { const K = new Map(); for (const it of list) { const k = [it.npc, it.f ? 1 : 0, it.v || 0, JSON.stringify(it.pose || 0), (it.head || []).join(), it.mat ? it.mat.uuid : ''].join('|'); if (!K.has(k)) K.set(k, []); K.get(k).push(it); }
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    K.forEach(L => { const it = L[0], c = makeChar({npc:it.npc, female:!!it.f, variant:it.v, extras:[], hat:null}), off = a => { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }; off(ALLCHARS); off(E.chars); c.noMoves = true;
      let n = 0; const w = () => { if (!c.glb) { if (n++ < 900) setTimeout(w, 200); return; } try { bake(c, it, (g, mat) => { const m = new THREE.InstancedMesh(g, mat, L.length); L.forEach((p, i) => { const s = p.s || 1; m.setMatrixAt(i, M4.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.ry || 0, 0)), new THREE.Vector3(s, s, s))); }); m.castShadow = o.shadow !== false; m.receiveShadow = false; m.frustumCulled = false; m.userData.still = 1; parent.add(m); if (o.done) o.done(m); }); } catch (err) { console.error('still', it.npc, err); } }; setTimeout(w, 60); }); }
  return {put, POSE};
})();
window.STILL = STILL;
