import type { ArtifactKind, MaybePromise } from "../primitives";

export interface ArtifactWriteRequest {
  kind: ArtifactKind;
  path?: string;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface ArtifactStore {
  write(request: ArtifactWriteRequest): MaybePromise<string | null>;
}
