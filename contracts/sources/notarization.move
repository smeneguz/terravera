module terravera::notarization;

use iota::event;
use iota::clock::{Self, Clock};
use std::string::String;

// ─── Structs ───

public struct NotarizedDoc has key, store {
    id: UID,
    doc_hash: String,
    doc_type: String,
    passport_id: address,
    notarized_by: address,
    notarized_at: u64,
}

// ─── Events ───

public struct DocNotarized has copy, drop {
    doc_id: address,
    doc_hash: String,
    doc_type: String,
    passport_id: address,
    timestamp: u64,
}

// ─── Public functions ───

public entry fun notarize(
    doc_hash: String,
    doc_type: String,
    passport_id: address,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let now = clock::timestamp_ms(clock);
    let sender = ctx.sender();

    let doc = NotarizedDoc {
        id: object::new(ctx),
        doc_hash,
        doc_type,
        passport_id,
        notarized_by: sender,
        notarized_at: now,
    };

    let doc_id = doc.id.to_address();
    event::emit(DocNotarized {
        doc_id,
        doc_hash: doc.doc_hash,
        doc_type: doc.doc_type,
        passport_id,
        timestamp: now,
    });

    transfer::transfer(doc, sender);
}

public fun verify(doc: &NotarizedDoc, expected_hash: String): bool {
    doc.doc_hash == expected_hash
}
