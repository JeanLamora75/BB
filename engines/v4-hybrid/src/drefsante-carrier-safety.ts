/** Drefsante 0.8 SquareSafetyWithProbabilityToReachIt predicates.
 * Keep movement and catch safety distinct from the destination security.
 */
export type NativeCarrierSafetyInputs = Readonly<{
 movementSafe: boolean;
 catchSafe: boolean;
 inBorder: boolean;
 destinationSafe: boolean;
}>;

export function nativeCarrierSafety(input: NativeCarrierSafetyInputs): Readonly<{
 safeExecution: boolean;
 nextBorderReachable: boolean;
}> {
 return {
  safeExecution: input.movementSafe && input.catchSafe,
  nextBorderReachable: input.inBorder && !input.destinationSafe,
 };
}
