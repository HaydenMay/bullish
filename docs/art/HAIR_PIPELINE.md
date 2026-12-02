# Hair pipeline

The body and face are built in code. Hair is sculpted in Tripo and dropped on top.

1. **Concept:** give ChatGPT `docs/art/bald-base/bald_turnaround.png` and ask for one hairstyle in
   **solid magenta (#FF00FF)**, front/side/back, head/face/hoodie unchanged.
2. **Model:** run it through Tripo image-to-3D (multi-view: front, left, back) and export a `.glb`.
3. **Cut:** the hair is cut out by its magenta texture color. Texture seams are merged so
   nothing splits apart, the cut edge is trimmed and smoothed, and the result is saved to
   `prototypes/character-test/assets/hair_<style>.glb`.
4. **Fit:** add an entry to `HAIR_MODELS` in `character.js`. Hair sculpted on the bald base uses
   `fit: 'direct'` (center + scale taken from the Tripo head's eyes/brows/chin). Anything closer
   to the skin than `gap` is pushed out automatically. Color comes from the hair swatches.

**Keep using the existing bald-base renders** for new hair, even though the face has changed since.
The top of the head is unchanged, and the automatic fit is measured against the face in those renders.
