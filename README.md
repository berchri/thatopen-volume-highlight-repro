# ThatOpen VolumeMeasurement / Hoverer highlight the wrong item

Minimal reproduction for `@thatopen/components-front` 3.6.1: the `VolumeMeasurement` highlight and the hover preview (`Hoverer`) are drawn on a **different column** than the one that was picked. The volume label shows the correct value at the correct position.

[Open in StackBlitz](https://stackblitz.com/github/berchri/thatopen-volume-highlight-repro)

## Run locally

```bash
npm install
npm run dev
```

## Steps

1. Wait for the model to load. Only the columns (`IFCCOLUMN`) are shown, everything else is hidden.
2. Hover a column: the hover preview highlights a different column (or nothing).
3. Double-click a column: the volume label appears on the clicked column, the blue highlight on a different one.

Only some columns are affected (141 of 176 in this model, e.g. those on the right side of the initial view). Columns whose index range lies outside the compacted part of the tile's index are highlighted correctly; if one looks correct, try another.

![Label on the clicked column, highlight on other columns](repro.png)

## Expected

The highlight covers exactly the picked column.

## Cause

- `FragmentsModel.getItemDrawChunks()` returns chunks that address the tile's **full** index.
- When many items in a tile are not drawn (hidden, or dropped out of the geometry LOD), `MeshManager.applyCompactIndex()` compacts the tile's GPU index (`geometry.index`) and keeps the original in `geometry.userData.fullIndex`.
- `buildProxy()` in `Hoverer` and in the volume measure element uses `geometry.index` (compacted) with the full-index chunks, so a different part of the tile is drawn.

## Suggested fix

Use the full index in both `buildProxy()` implementations. The existing helper `outlineIndex()` (`packages/front/src/core/PostproductionRenderer/src/outline-index.ts`) returns `userData.fullIndex` as an attribute and falls back to `geometry.index`; the outline passes already use it.

Suggested fix in `packages/front/src/fragments/Hoverer/index.ts`:

```diff
+import { outlineIndex } from "../../core/PostproductionRenderer/src/outline-index";
 ...
   private buildProxy(
     tile: THREE.Mesh,
     positions: Uint32Array,
     sizes: Uint32Array,
   ): THREE.Mesh {
     const sourceGeom = tile.geometry;
     const proxyGeom = new THREE.BufferGeometry();
     proxyGeom.attributes = sourceGeom.attributes;
-    if (sourceGeom.index) proxyGeom.setIndex(sourceGeom.index);
+    // Draw chunks address the full index, not the compacted geometry.index.
+    const index = outlineIndex(sourceGeom);
+    if (index) proxyGeom.setIndex(index);
     proxyGeom.boundingBox = sourceGeom.boundingBox;
     proxyGeom.boundingSphere = sourceGeom.boundingSphere;
```

Suggested fix in `packages/front/src/utils/measure-volume.ts`:

```diff
+import { outlineIndex } from "../core/PostproductionRenderer/src/outline-index";
 ...
   private buildProxy(
     tile: THREE.Mesh,
     positions: Uint32Array,
     sizes: Uint32Array,
   ): THREE.Mesh {
     const sourceGeom = tile.geometry as THREE.BufferGeometry;
     const proxyGeom = new THREE.BufferGeometry();
     proxyGeom.attributes = sourceGeom.attributes;
-    if (sourceGeom.index) proxyGeom.setIndex(sourceGeom.index);
+    // Draw chunks address the full index, not the compacted geometry.index.
+    const index = outlineIndex(sourceGeom);
+    if (index) proxyGeom.setIndex(index);
     proxyGeom.boundingBox = sourceGeom.boundingBox;
     proxyGeom.boundingSphere = sourceGeom.boundingSphere;
```

With this change applied to the 3.6.1 build, hover preview and measurement highlight land on the picked column for all 176 columns.

## Versions

- @thatopen/components 3.6.0
- @thatopen/components-front 3.6.1
- @thatopen/fragments 3.6.1
- three 0.182.0
