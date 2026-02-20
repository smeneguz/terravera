#[test_only]
module terravera::escrow_vault_tests;

use iota::test_scenario::{Self as ts};
use iota::clock;
use iota::coin;
use iota::iota::IOTA;
use terravera::mineral_passport::{Self, MineralPassport, PassportRegistry};
use terravera::escrow_vault::{Self, EscrowVault};

const MINE_OPERATOR: address = @0xA;
const NON_FUNDER: address = @0xB;
const FUNDER: address = @0xF;

#[test]
fun test_create_and_release_escrow() {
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
            b"cobalt".to_string(),
            b"COB-ESC-001".to_string(),
            5000,
            b"CD".to_string(),
            b"Kolwezi Mine".to_string(),
            true,
            12000,
            b"hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    // Create escrow
    scenario.next_tx(FUNDER);
    {
        let passport = scenario.take_shared<MineralPassport>();
        let passport_id = passport.passport_id_address();
        let clock = clock::create_for_testing(scenario.ctx());

        let fund_coin = coin::mint_for_testing<IOTA>(1_000_000_000, scenario.ctx());

        escrow_vault::create_escrow(
            passport_id,
            MINE_OPERATOR,
            vector[0, 1, 2, 3],
            vector[250_000_000, 250_000_000, 250_000_000, 250_000_000],
            fund_coin,
            &clock,
            scenario.ctx(),
        );

        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    // Release milestone 0
    scenario.next_tx(FUNDER);
    {
        let mut vault = scenario.take_shared<EscrowVault>();
        let passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());

        escrow_vault::release_milestone(&mut vault, &passport, 0, &clock, scenario.ctx());

        let (status, released, total) = escrow_vault::get_vault_status(&vault);
        assert!(status == 0);
        assert!(released == 250_000_000);
        assert!(total == 1_000_000_000);

        clock.destroy_for_testing();
        ts::return_shared(vault);
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
fun test_cancel_escrow() {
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
            b"COB-CANCEL".to_string(),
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
    // Create escrow
    scenario.next_tx(FUNDER);
    {
        let passport = scenario.take_shared<MineralPassport>();
        let passport_id = passport.passport_id_address();
        let clock = clock::create_for_testing(scenario.ctx());
        let fund_coin = coin::mint_for_testing<IOTA>(500_000_000, scenario.ctx());

        escrow_vault::create_escrow(
            passport_id,
            MINE_OPERATOR,
            vector[0, 1],
            vector[250_000_000, 250_000_000],
            fund_coin,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    // Cancel escrow
    scenario.next_tx(FUNDER);
    {
        let vault = scenario.take_shared<EscrowVault>();
        escrow_vault::cancel_escrow(vault, scenario.ctx());
    };
    scenario.end();
}

#[test]
#[expected_failure(abort_code = 5, location = terravera::escrow_vault)]
fun test_cannot_release_future_milestone() {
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
            b"COB-FUTURE".to_string(),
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
    scenario.next_tx(FUNDER);
    {
        let passport = scenario.take_shared<MineralPassport>();
        let passport_id = passport.passport_id_address();
        let clock = clock::create_for_testing(scenario.ctx());
        let fund_coin = coin::mint_for_testing<IOTA>(1_000_000_000, scenario.ctx());
        escrow_vault::create_escrow(
            passport_id,
            MINE_OPERATOR,
            vector[0, 1, 2, 3],
            vector[250_000_000, 250_000_000, 250_000_000, 250_000_000],
            fund_coin,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    // Try to release milestone 1 when passport is still at stage 0
    scenario.next_tx(FUNDER);
    {
        let mut vault = scenario.take_shared<EscrowVault>();
        let passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        escrow_vault::release_milestone(&mut vault, &passport, 1, &clock, scenario.ctx());
        clock.destroy_for_testing();
        ts::return_shared(vault);
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
#[expected_failure(abort_code = 4, location = terravera::escrow_vault)]
fun test_non_funder_cannot_release() {
    let mut scenario = ts::begin(MINE_OPERATOR);
    {
        mineral_passport::init_for_testing(scenario.ctx());
    };
    scenario.next_tx(MINE_OPERATOR);
    {
        let mut registry = scenario.take_shared<PassportRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        mineral_passport::create_passport(
            &mut registry, b"cobalt".to_string(), b"COB-AUTH".to_string(),
            1000, b"CD".to_string(), b"Mine".to_string(), true, 5000,
            b"hash".to_string(), &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(registry);
    };
    scenario.next_tx(FUNDER);
    {
        let passport = scenario.take_shared<MineralPassport>();
        let passport_id = passport.passport_id_address();
        let clock = clock::create_for_testing(scenario.ctx());
        let fund_coin = coin::mint_for_testing<IOTA>(500_000_000, scenario.ctx());
        escrow_vault::create_escrow(
            passport_id, MINE_OPERATOR, vector[0, 1],
            vector[250_000_000, 250_000_000], fund_coin, &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
        ts::return_shared(passport);
    };
    scenario.next_tx(NON_FUNDER);
    {
        let mut vault = scenario.take_shared<EscrowVault>();
        let passport = scenario.take_shared<MineralPassport>();
        let clock = clock::create_for_testing(scenario.ctx());
        escrow_vault::release_milestone(&mut vault, &passport, 0, &clock, scenario.ctx());
        clock.destroy_for_testing();
        ts::return_shared(vault);
        ts::return_shared(passport);
    };
    scenario.end();
}

#[test]
#[expected_failure(abort_code = 2, location = terravera::escrow_vault)]
fun test_milestone_amounts_must_match_total() {
    let mut scenario = ts::begin(FUNDER);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        let fund_coin = coin::mint_for_testing<IOTA>(1_000_000_000, scenario.ctx());
        escrow_vault::create_escrow(
            @0x1, MINE_OPERATOR, vector[0, 1],
            vector[250_000_000, 250_000_000], fund_coin, &clock, scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.end();
}
