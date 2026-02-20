module terravera::mineral_passport;

use iota::event;
use iota::clock::{Self, Clock};
use std::string::String;

// ─── Structs ───

public struct SupplyChainStep has store, copy, drop {
    stage: u8,
    actor: address,
    location: String,
    description: String,
    doc_hash: String,
    carbon_added_g: u64,
    timestamp: u64,
}

public struct MineralPassport has key, store {
    id: UID,
    mineral_type: String,
    batch_id: String,
    weight_kg: u64,
    origin_country: String,
    origin_mine: String,
    extraction_date: u64,
    current_stage: u8,
    conflict_free: bool,
    carbon_footprint_g: u64,
    steps: vector<SupplyChainStep>,
    created_at: u64,
}

public struct PassportRegistry has key {
    id: UID,
    total_passports: u64,
    total_weight_kg: u64,
}

// ─── Events ───

public struct PassportCreated has copy, drop {
    passport_id: address,
    mineral_type: String,
    batch_id: String,
    weight_kg: u64,
    origin_country: String,
}

public struct StepAdded has copy, drop {
    passport_id: address,
    stage: u8,
    actor: address,
    location: String,
    carbon_added_g: u64,
    timestamp: u64,
}

public struct PassportFinalised has copy, drop {
    passport_id: address,
    total_carbon_g: u64,
    total_steps: u64,
}

// ─── Init ───

fun init(ctx: &mut TxContext) {
    let registry = PassportRegistry {
        id: object::new(ctx),
        total_passports: 0,
        total_weight_kg: 0,
    };
    transfer::share_object(registry);
}

// ─── Public functions ───

public entry fun create_passport(
    registry: &mut PassportRegistry,
    mineral_type: String,
    batch_id: String,
    weight_kg: u64,
    origin_country: String,
    origin_mine: String,
    conflict_free: bool,
    initial_carbon_g: u64,
    doc_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let now = clock::timestamp_ms(clock);
    let sender = ctx.sender();

    let first_step = SupplyChainStep {
        stage: 0,
        actor: sender,
        location: origin_mine,
        description: b"Extraction".to_string(),
        doc_hash,
        carbon_added_g: initial_carbon_g,
        timestamp: now,
    };

    let passport = MineralPassport {
        id: object::new(ctx),
        mineral_type,
        batch_id,
        weight_kg,
        origin_country,
        origin_mine: first_step.location,
        extraction_date: now,
        current_stage: 0,
        conflict_free,
        carbon_footprint_g: initial_carbon_g,
        steps: vector[first_step],
        created_at: now,
    };

    registry.total_passports = registry.total_passports + 1;
    registry.total_weight_kg = registry.total_weight_kg + weight_kg;

    let passport_id = passport.id.to_address();

    event::emit(PassportCreated {
        passport_id,
        mineral_type: passport.mineral_type,
        batch_id: passport.batch_id,
        weight_kg,
        origin_country: passport.origin_country,
    });

    transfer::share_object(passport);
}

public entry fun add_processing_step(
    passport: &mut MineralPassport,
    location: String,
    description: String,
    doc_hash: String,
    carbon_added_g: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(passport.current_stage == 0, 0);
    let now = clock::timestamp_ms(clock);
    let sender = ctx.sender();

    let step = SupplyChainStep {
        stage: 1,
        actor: sender,
        location,
        description,
        doc_hash,
        carbon_added_g,
        timestamp: now,
    };

    passport.steps.push_back(step);
    passport.current_stage = 1;
    passport.carbon_footprint_g = passport.carbon_footprint_g + carbon_added_g;

    event::emit(StepAdded {
        passport_id: passport.id.to_address(),
        stage: 1,
        actor: sender,
        location: step.location,
        carbon_added_g,
        timestamp: now,
    });
}

public entry fun add_shipping_step(
    passport: &mut MineralPassport,
    location: String,
    description: String,
    doc_hash: String,
    carbon_added_g: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(passport.current_stage == 1, 1);
    let now = clock::timestamp_ms(clock);
    let sender = ctx.sender();

    let step = SupplyChainStep {
        stage: 2,
        actor: sender,
        location,
        description,
        doc_hash,
        carbon_added_g,
        timestamp: now,
    };

    passport.steps.push_back(step);
    passport.current_stage = 2;
    passport.carbon_footprint_g = passport.carbon_footprint_g + carbon_added_g;

    event::emit(StepAdded {
        passport_id: passport.id.to_address(),
        stage: 2,
        actor: sender,
        location: step.location,
        carbon_added_g,
        timestamp: now,
    });
}

public entry fun add_delivery_step(
    passport: &mut MineralPassport,
    location: String,
    description: String,
    doc_hash: String,
    carbon_added_g: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(passport.current_stage == 2, 2);
    let now = clock::timestamp_ms(clock);
    let sender = ctx.sender();

    let step = SupplyChainStep {
        stage: 3,
        actor: sender,
        location,
        description,
        doc_hash,
        carbon_added_g,
        timestamp: now,
    };

    passport.steps.push_back(step);
    passport.current_stage = 3;
    passport.carbon_footprint_g = passport.carbon_footprint_g + carbon_added_g;

    event::emit(StepAdded {
        passport_id: passport.id.to_address(),
        stage: 3,
        actor: sender,
        location: step.location,
        carbon_added_g,
        timestamp: now,
    });
}

public entry fun finalise_passport(
    passport: &mut MineralPassport,
    _clock: &Clock,
    _ctx: &mut TxContext,
) {
    assert!(passport.current_stage == 3, 3);
    passport.current_stage = 4;

    let total_carbon = passport.carbon_footprint_g;
    let total_steps = passport.steps.length();

    event::emit(PassportFinalised {
        passport_id: passport.id.to_address(),
        total_carbon_g: total_carbon,
        total_steps,
    });
}

public fun get_total_carbon(passport: &MineralPassport): u64 {
    passport.carbon_footprint_g
}

public fun get_step_count(passport: &MineralPassport): u64 {
    passport.steps.length()
}

public fun current_stage(passport: &MineralPassport): u8 {
    passport.current_stage
}

public fun passport_id_address(passport: &MineralPassport): address {
    passport.id.to_address()
}

// ─── Test helpers ───

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
