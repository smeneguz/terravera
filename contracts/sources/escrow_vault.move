module terravera::escrow_vault;

use iota::event;
use iota::clock::{Self, Clock};
use iota::coin::{Self, Coin};
use iota::iota::IOTA;
use iota::balance::Balance;
use terravera::mineral_passport::MineralPassport;

// ─── Structs ───

public struct Milestone has store, copy, drop {
    stage: u8,
    amount: u64,
    released: bool,
    released_at: u64,
}

public struct EscrowVault has key {
    id: UID,
    funder: address,
    beneficiary: address,
    passport_id: address,
    total_amount: u64,
    released_amount: u64,
    balance: Balance<IOTA>,
    milestones: vector<Milestone>,
    status: u8,
}

// ─── Events ───

public struct EscrowCreated has copy, drop {
    vault_id: address,
    funder: address,
    beneficiary: address,
    total_amount: u64,
    num_milestones: u64,
}

public struct MilestoneReleased has copy, drop {
    vault_id: address,
    stage: u8,
    amount: u64,
    beneficiary: address,
    timestamp: u64,
}

public struct EscrowCompleted has copy, drop {
    vault_id: address,
    total_released: u64,
}

// ─── Public functions ───

public entry fun create_escrow(
    passport_id: address,
    beneficiary: address,
    milestone_stages: vector<u8>,
    milestone_amounts: vector<u64>,
    coin: Coin<IOTA>,
    _clock: &Clock,
    ctx: &mut TxContext,
) {
    let len = milestone_stages.length();
    assert!(len > 0, 0);
    assert!(len == milestone_amounts.length(), 1);

    let total = coin.value();
    let mut sum = 0u64;
    let mut milestones = vector[];
    let mut i = 0;
    while (i < len) {
        let amount = milestone_amounts[i];
        sum = sum + amount;
        milestones.push_back(Milestone {
            stage: milestone_stages[i],
            amount,
            released: false,
            released_at: 0,
        });
        i = i + 1;
    };
    assert!(sum == total, 2);

    let funder = ctx.sender();
    let vault = EscrowVault {
        id: object::new(ctx),
        funder,
        beneficiary,
        passport_id,
        total_amount: total,
        released_amount: 0,
        balance: coin.into_balance(),
        milestones,
        status: 0,
    };

    let vault_id = vault.id.to_address();
    event::emit(EscrowCreated {
        vault_id,
        funder,
        beneficiary,
        total_amount: total,
        num_milestones: len,
    });

    transfer::share_object(vault);
}

public entry fun release_milestone(
    vault: &mut EscrowVault,
    passport: &MineralPassport,
    stage: u8,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(vault.status == 0, 3);
    assert!(ctx.sender() == vault.funder, 4);
    assert!(passport.current_stage() >= stage, 5);

    let now = clock::timestamp_ms(clock);
    let len = vault.milestones.length();
    let mut i = 0;
    let mut found = false;

    while (i < len) {
        let milestone = &mut vault.milestones[i];
        if (milestone.stage == stage && !milestone.released) {
            let amount = milestone.amount;
            milestone.released = true;
            milestone.released_at = now;

            let payment = coin::from_balance(vault.balance.split(amount), ctx);
            transfer::public_transfer(payment, vault.beneficiary);

            vault.released_amount = vault.released_amount + amount;
            found = true;

            event::emit(MilestoneReleased {
                vault_id: vault.id.to_address(),
                stage,
                amount,
                beneficiary: vault.beneficiary,
                timestamp: now,
            });

            break
        };
        i = i + 1;
    };
    assert!(found, 6);

    if (vault.released_amount == vault.total_amount) {
        vault.status = 1;
        event::emit(EscrowCompleted {
            vault_id: vault.id.to_address(),
            total_released: vault.released_amount,
        });
    };
}

public entry fun cancel_escrow(
    vault: EscrowVault,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == vault.funder, 4);
    assert!(vault.released_amount == 0, 7);

    let EscrowVault {
        id,
        funder,
        beneficiary: _,
        passport_id: _,
        total_amount: _,
        released_amount: _,
        balance,
        milestones: _,
        status: _,
    } = vault;

    let refund = coin::from_balance(balance, ctx);
    transfer::public_transfer(refund, funder);
    object::delete(id);
}

public fun get_vault_status(vault: &EscrowVault): (u8, u64, u64) {
    (vault.status, vault.released_amount, vault.total_amount)
}
