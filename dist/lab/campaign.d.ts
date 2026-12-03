import { type LabConfig } from './config.js';
import { MatchDiagnosticError } from '../ai/match.js';
import type { Side } from '../index.js';
export declare const CAMPAIGN_PAIRS: readonly ["HH", "OO", "EE", "HO", "HE", "OE"];
export declare const CAMPAIGN_LEVELS: readonly ["AA", "BA", "CA", "CB", "BB", "CC"];
export type CampaignCase = {
    id: string;
    pair: string;
    comparison: string;
    block: number;
    orientation: number;
    candidateSide: Side;
    config: LabConfig;
};
type CampaignRequest = {
    pairs: readonly string[];
    comparisons: readonly string[];
    masterSeed: number;
    blocks: number;
    turnsPerHalf?: number;
};
export declare function campaignSeed(master: number, block: number): number;
export declare function campaignPlan(input: unknown): {
    schema: "bb-campaign-plan-v1";
    qualification: "diagnostic-only";
    seedDerivation: string;
    request: CampaignRequest;
    cases: CampaignCase[];
    limitations: string[];
};
export type CampaignPlan = ReturnType<typeof campaignPlan>;
export type CampaignSuccess = {
    id: string;
    status: 'success';
    score: readonly number[];
    turns: readonly number[];
    expanded: number;
    turnovers: readonly number[];
    touchdowns: readonly number[];
    frames: number;
    fingerprint: string;
    manifestHash: string;
};
export type CampaignFailure = {
    id: string;
    status: 'failure';
    error: string;
    phase: string | null;
    step: number | null;
    partial: MatchDiagnosticError['partial'];
    diagnostics: MatchDiagnosticError['diagnostics'];
};
export type CampaignResult = CampaignSuccess | CampaignFailure;
export declare function runCampaignCase(c: CampaignCase): Promise<CampaignResult>;
export declare function summarizeCampaign(plan: CampaignPlan, results: readonly CampaignResult[]): {
    schema: "bb-campaign-summary-v1";
    qualification: "diagnostic-only";
    expected: number;
    successful: number;
    failed: number;
    missing: number;
    complete: boolean;
    cells: {
        pair: string;
        comparison: string;
        expected: number;
        successful: number;
        failed: number;
        missing: number;
        wins: number;
        draws: number;
        losses: number;
        matchPoints: number | null;
        scoreDifference: number | null;
        tdFor: number;
        tdAgainst: number;
        turnovers: number;
        expanded: number;
        complete: boolean;
        analysis: {
            completeBlocks: number;
            plannedBlocks: number;
            estimate: number | null;
            interval: import("./bootstrap.js").Interval | null;
            reason: string | null;
        };
    }[];
    mirror: {
        completeBlocks: number;
        plannedBlocks: number;
        estimate: number | null;
        interval: import("./bootstrap.js").Interval | null;
        reason: string | null;
        comparison: string;
        pairs: string[];
    }[];
    limitations: string[];
};
export {};
