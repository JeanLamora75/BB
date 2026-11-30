import type { MatchDiagnostic } from '../ai/match.js';
export interface HashProvider {
    readonly subtle: {
        digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer>;
    };
}
export declare function sha256(text: string, provider?: HashProvider): Promise<string>;
export declare function hashCanonical(value: unknown, provider?: HashProvider): Promise<string>;
export declare function matchFingerprints(result: MatchDiagnostic, provider?: HashProvider): Promise<{
    schema: "bb-fingerprints-v1";
    algorithm: "SHA-256";
    canonical: "bb-canonical-json-v1";
    sections: {
        [k: string]: string;
    };
    combined: string;
}>;
