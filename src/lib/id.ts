/** Collision-resistant id for client-created records. */
export function createId(): string {
  return crypto.randomUUID();
}
