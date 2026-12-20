# Shared exterior material maps

These compact maps are derived from [Sandstone Cracks](https://polyhaven.com/a/sandstone_cracks) by Rob Tuytel, [Poly Haven CC0 license](https://polyhaven.com/license). Comparable sandstone, not a scan or a verified material sample from Barclay House. Input maps: official 1K Diffuse JPG, Rough JPG and OpenGL normal PNG; these exact input downloads were verified against the provider's asset metadata in the preceding façade study. The processing script requires Pillow, and can be run with the original 1K maps saved as Diffuse.jpg, Rough.jpg and Normal-GL.png.

- ashlar-color.jpg: 512², warm stone tint plus measured scan variation; sRGB.
- ashlar-orm.png: 256² RGB; red neutral white (not a geometric AO bake), green scanned roughness remapped, blue zero metallic.
- ashlar-normal.png: 256² OpenGL tangent-space normal. Strength limited by the material.

No roofing photos, private architectural drawings, user-supplied reference sheet or Google content are embedded. These are independent CC0 source textures. Existing building geometry provides the masonry joints, window reveals and ornament.

ashlar-jointed.jpg adds an **indicative** staggered joint color pattern over the same scan (roughly 0.67 m by 0.33 m per block with thin joints). It is used only for coplanar, outward-facing backing panels in the combined upper façade mesh. Existing modeled ground-level rustication, trim, cornices, and carved ornament retain the unjointed stone tile. Joint positions and dimensions are not confirmed by an elevation drawing.

rear-render.jpg is a low-contrast neutral tint of the same CC0 diffuse scan, approximating the light rear render visible in contractor photographs. It is used on the two original concrete-block materials, with matte roughness (0.84), broad vertex weathering and no coarse normal map. It is not a site survey or verified render product; geometry is unmodified.
