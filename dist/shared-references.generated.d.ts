export declare const SKILL_IDS: {
    readonly Block: 0;
    readonly Dodge: 1;
    readonly SureHands: 2;
    readonly Pass: 3;
    readonly Catch: 4;
    readonly Sprint: 5;
    readonly Leap: 6;
    readonly Tackle: 7;
    readonly ThickSkull: 8;
    readonly Dauntless: 9;
    readonly Frenzy: 10;
};
export declare const PLAYER_PROFILES: {
    readonly human_lineman: {
        readonly race: "human";
        readonly position: "lineman";
        readonly ma: 6;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 8;
        readonly cost: 50000;
        readonly skills: readonly [];
    };
    readonly human_thrower: {
        readonly race: "human";
        readonly position: "thrower";
        readonly ma: 6;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 8;
        readonly cost: 70000;
        readonly skills: readonly ["SureHands", "Pass"];
    };
    readonly human_catcher: {
        readonly race: "human";
        readonly position: "catcher";
        readonly ma: 8;
        readonly st: 2;
        readonly ag: 3;
        readonly av: 7;
        readonly cost: 70000;
        readonly skills: readonly ["Catch", "Dodge"];
    };
    readonly human_blitzer: {
        readonly race: "human";
        readonly position: "blitzer";
        readonly ma: 7;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 8;
        readonly cost: 90000;
        readonly skills: readonly ["Block"];
    };
    readonly orc_lineman: {
        readonly race: "orc";
        readonly position: "lineman";
        readonly ma: 5;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 9;
        readonly cost: 50000;
        readonly skills: readonly [];
    };
    readonly orc_thrower: {
        readonly race: "orc";
        readonly position: "thrower";
        readonly ma: 5;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 8;
        readonly cost: 70000;
        readonly skills: readonly ["SureHands", "Pass"];
    };
    readonly orc_black_orc: {
        readonly race: "orc";
        readonly position: "black-orc";
        readonly ma: 4;
        readonly st: 4;
        readonly ag: 2;
        readonly av: 9;
        readonly cost: 80000;
        readonly skills: readonly [];
    };
    readonly orc_blitzer: {
        readonly race: "orc";
        readonly position: "blitzer";
        readonly ma: 6;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 9;
        readonly cost: 80000;
        readonly skills: readonly ["Block"];
    };
    readonly elf_lineman: {
        readonly race: "elf";
        readonly position: "lineman";
        readonly ma: 7;
        readonly st: 3;
        readonly ag: 4;
        readonly av: 7;
        readonly cost: 70000;
        readonly skills: readonly [];
    };
    readonly elf_thrower: {
        readonly race: "elf";
        readonly position: "thrower";
        readonly ma: 7;
        readonly st: 3;
        readonly ag: 4;
        readonly av: 7;
        readonly cost: 90000;
        readonly skills: readonly ["Pass"];
    };
    readonly elf_catcher: {
        readonly race: "elf";
        readonly position: "catcher";
        readonly ma: 8;
        readonly st: 2;
        readonly ag: 4;
        readonly av: 7;
        readonly cost: 90000;
        readonly skills: readonly ["Catch", "Dodge", "Sprint"];
    };
    readonly elf_wardancer: {
        readonly race: "elf";
        readonly position: "wardancer";
        readonly ma: 8;
        readonly st: 3;
        readonly ag: 4;
        readonly av: 7;
        readonly cost: 120000;
        readonly skills: readonly ["Block", "Dodge", "Leap"];
    };
    readonly dwarf_blocker: {
        readonly race: "dwarf";
        readonly position: "blocker";
        readonly ma: 4;
        readonly st: 3;
        readonly ag: 2;
        readonly av: 9;
        readonly cost: 70000;
        readonly skills: readonly ["Block", "Tackle", "ThickSkull"];
    };
    readonly dwarf_runner: {
        readonly race: "dwarf";
        readonly position: "runner";
        readonly ma: 6;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 8;
        readonly cost: 80000;
        readonly skills: readonly ["SureHands", "ThickSkull"];
    };
    readonly dwarf_blitzer: {
        readonly race: "dwarf";
        readonly position: "blitzer";
        readonly ma: 5;
        readonly st: 3;
        readonly ag: 3;
        readonly av: 9;
        readonly cost: 80000;
        readonly skills: readonly ["Block", "ThickSkull"];
    };
    readonly dwarf_troll_slayer: {
        readonly race: "dwarf";
        readonly position: "troll-slayer";
        readonly ma: 5;
        readonly st: 3;
        readonly ag: 2;
        readonly av: 8;
        readonly cost: 90000;
        readonly skills: readonly ["Block", "Dauntless", "Frenzy", "ThickSkull"];
    };
};
