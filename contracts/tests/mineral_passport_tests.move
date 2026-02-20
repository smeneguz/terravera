#[test_only]
module terravera::mineral_passport_tests;

use iota::test_scenario::{Self as ts};
use iota::clock;
use terravera::mineral_passport::{Self, MineralPassport, PassportRegistry};

const MINE_OPERATOR: address = @0xA;
const REFINERY: address = @0xB;
const SHIPPER: address = @0xC;
const FACTORY: address = @0xD;

#[test]
fun test_create_passport() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        mineral_passport::create_passport(
            &mut registry,
            b"cobalt".to_string(),
            b"COB-2026-001".to_string(),
            5000,
            b"CD".to_string(),
            b"Kolwezi Mine".to_string(),
            true,
            12000,
            b"abc123hash".to_string(),
            &clock,
            scenario.ctx(),
        );

        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let passport = scenario.take_shared<MineralPassport>();
        assert!(passport.current_stage() == 0);
        assert!(passport.get_total_carbon() == 12000);
        assert!(passport.get_step_count() == 1);
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
fun test_add_processing_step() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry,
            b"cobalt".to_string(),
            b"COB-2026-002".to_string(),
            3000,
            b"CD".to_string(),
            b"Kolwezi Mine".to_string(),
            true,
            10000,
            b"hash1".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    scenario.next_tx(REFINERY);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_processing_step(
            &mut passport,
            b"Likasi, DRC".to_string(),
            b"Smelting and purification".to_string(),
            b"hash2".to_string(),
            8500,
            &clock,
            scenario.ctx(),
        );
        assert!(passport.current_stage() == 1);
        assert!(passport.get_total_carbon() == 18500);
        assert!(passport.get_step_count() == 2);
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
fun test_full_supply_chain() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    // Create passport
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry,
            b"tantalum".to_string(),
            b"TAN-2026-001".to_string(),
            1000,
            b"CD".to_string(),
            b"Rubaya Mine".to_string(),
            true,
            5000,
            b"ext_hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    // Processing
    scenario.next_tx(REFINERY);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_processing_step(
            &mut passport,
            b"Likasi".to_string(),
            b"Smelting".to_string(),
            b"proc_hash".to_string(),
            3000,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    // Shipping
    scenario.next_tx(SHIPPER);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_shipping_step(
            &mut passport,
            b"Dar es Salaam -> Hamburg".to_string(),
            b"Container MSKU1234567".to_string(),
            b"ship_hash".to_string(),
            20000,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    // Delivery
    scenario.next_tx(FACTORY);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_delivery_step(
            &mut passport,
            b"Hamburg, Germany".to_string(),
            b"Received at BASF plant".to_string(),
            b"del_hash".to_string(),
            1000,
            &clock,
            scenario.ctx(),
        );
        assert!(passport.current_stage() == 3);
        assert!(passport.get_total_carbon() == 29000);
        assert!(passport.get_step_count() == 4);
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
fun test_finalise_passport() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry, b"cobalt".to_string(), b"COB-FIN".to_string(),
            1000, b"CD".to_string(), b"Mine".to_string(), true, 5000,
            b"h".to_string(), &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    scenario.next_tx(REFINERY);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_processing_step(
            &mut passport, b"L".to_string(), b"S".to_string(),
            b"h".to_string(), 3000, &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.next_tx(SHIPPER);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_shipping_step(
            &mut passport, b"P".to_string(), b"C".to_string(),
            b"h".to_string(), 2000, &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.next_tx(FACTORY);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_delivery_step(
            &mut passport, b"H".to_string(), b"R".to_string(),
            b"h".to_string(), 500, &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::finalise_passport(&mut passport, &clock, scenario.ctx());
        assert!(passport.current_stage() == 4);
        assert!(passport.get_total_carbon() == 10500);
        assert!(passport.get_step_count() == 4);
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
#[expected_failure(abort_code = 3, location = terravera::mineral_passport)]
fun test_cannot_finalise_early() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry, b"cobalt".to_string(), b"COB-EARLY".to_string(),
            1000, b"CD".to_string(), b"Mine".to_string(), true, 5000,
            b"h".to_string(), &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::finalise_passport(&mut passport, &clock, scenario.ctx());
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
#[expected_failure(abort_code = 1, location = terravera::mineral_passport)]
fun test_cannot_skip_stage() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry,
            b"cobalt".to_string(),
            b"COB-SKIP".to_string(),
            1000,
            b"CD".to_string(),
            b"Mine".to_string(),
            true,
            5000,
            b"hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    // Try to skip to shipping (stage 2) from extraction (stage 0)
    scenario.next_tx(SHIPPER);
    {
        let mut passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::add_shipping_step(
            &mut passport,
            b"Port".to_string(),
            b"Ship".to_string(),
            b"hash".to_string(),
            1000,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.end();
}
