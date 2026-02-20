module terravera::compliance;

use iota::event;
use iota::clock::{Self, Clock};
use std::string::String;

// ─── Structs ───

public struct ComplianceCertificate has key, store {
    id: UID,
    passport_id: address,
    oecd_step1_risk_identified: bool,
    oecd_step2_risk_assessed: bool,
    oecd_step3_risk_mitigated: bool,
    oecd_step4_audit_done: bool,
    oecd_step5_reported: bool,
    conflict_free_certified: bool,
    certifier: address,
    certified_at: u64,
    certificate_doc_hash: String,
}

// ─── Events ───

public struct CertificateIssued has copy, drop {
    cert_id: address,
    passport_id: address,
    conflict_free: bool,
    fully_compliant: bool,
    timestamp: u64,
}

// ─── Public functions ───

public entry fun issue_certificate(
    passport_id: address,
    step1: bool,
    step2: bool,
    step3: bool,
    step4: bool,
    step5: bool,
    conflict_free: bool,
    doc_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let now = clock::timestamp_ms(clock);
    let certifier = ctx.sender();
    let fully_compliant = step1 && step2 && step3 && step4 && step5 && conflict_free;

    let cert = ComplianceCertificate {
        id: object::new(ctx),
        passport_id,
        oecd_step1_risk_identified: step1,
        oecd_step2_risk_assessed: step2,
        oecd_step3_risk_mitigated: step3,
        oecd_step4_audit_done: step4,
        oecd_step5_reported: step5,
        conflict_free_certified: conflict_free,
        certifier,
        certified_at: now,
        certificate_doc_hash: doc_hash,
    };

    let cert_id = cert.id.to_address();
    event::emit(CertificateIssued {
        cert_id,
        passport_id,
        conflict_free,
        fully_compliant,
        timestamp: now,
    });

    transfer::transfer(cert, certifier);
}

public fun is_fully_compliant(cert: &ComplianceCertificate): bool {
    cert.oecd_step1_risk_identified
        && cert.oecd_step2_risk_assessed
        && cert.oecd_step3_risk_mitigated
        && cert.oecd_step4_audit_done
        && cert.oecd_step5_reported
        && cert.conflict_free_certified
}

public fun verify_certificate(cert: &ComplianceCertificate, expected_doc_hash: String): bool {
    cert.certificate_doc_hash == expected_doc_hash
}
