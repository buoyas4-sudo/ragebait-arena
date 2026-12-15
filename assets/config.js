/* Ragebait Arena — optional asset tuning.
 * You never need to edit this to use new art: just drop PNGs into the folders listed in ART_PROMPTS.md.
 * Only touch these numbers if a generated image needs nudging to line up.
 */
window.RAGEBAIT_ASSETS = {
  // Full key-pose fighter images (512x512, facing right). footX/footY = pixel where the feet touch the ground.
  // Shared visual height in world pixels. Combat stats stay independent.
  sheets: { height: 190 },
  fighters: {
    ramo:  { scale: 0.42, footX: 256, footY: 480 },
  },
  // Stage pieces. topFrac = how far down the image (0..1) the walkable top edge sits.
  // padX = extra world pixels the art extends beyond each end of the surface.
  stage: {
    floor:        { topFrac: 0.085, padX: 14 },
    awning_left:  { topFrac: 0.055, padX: 5 },
    awning_right: { topFrac: 0.055, padX: 5 },
  },
  // Draw the engine's bright ledge line on top of the art so landings always read (recommended).
  drawLedgeLines: true,
};
