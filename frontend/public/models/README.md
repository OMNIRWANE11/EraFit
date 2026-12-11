# Custom 3D Character GLB Models (Optional)

Drop optional rigged or morph-target Blender `.glb` character meshes here:

- `avatar-male.glb`
- `avatar-female.glb`

EraFit's `/api/models/availability` + `GlbAvatarLoader.tsx` automatically detect these files when present, bind `morphTargetInfluences` matching `height`, `chest`, `bust`, `waist`, `hips`, or `shoulders` to your 5 saved measurement sliders, and fall back to the sculpted `CharacterAvatar` seamlessly when these files are absent.
