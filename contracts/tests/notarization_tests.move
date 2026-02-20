#[test_only]
module terravera::notarization_tests;

use iota::test_scenario::{Self as ts};
use iota::clock;
use terravera::notarization::{Self, NotarizedDoc};

const NOTARY: address = @0xA;

#[test]
fun test_notarize_and_verify() {
    let mut scenario = ts::begin(NOTARY);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        notarization::notarize(
            b"sha256_abc123".to_string(),
            b"extraction_licence".to_string(),
            @0x1,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(NOTARY);
    {
        let doc = scenario.take_from_sender<NotarizedDoc>();
        assert!(notarization::verify(&doc, b"sha256_abc123".to_string()));
        ts::return_to_sender(&scenario, doc);
    };
    scenario.end();
}

#[test]
fun test_verify_wrong_hash() {
    let mut scenario = ts::begin(NOTARY);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        notarization::notarize(
            b"correct_hash".to_string(),
            b"assay_report".to_string(),
            @0x2,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(NOTARY);
    {
        let doc = scenario.take_from_sender<NotarizedDoc>();
        assert!(!notarization::verify(&doc, b"tampered_hash".to_string()));
        ts::return_to_sender(&scenario, doc);
    };
    scenario.end();
}

#[test]
fun test_multiple_documents() {
    let mut scenario = ts::begin(NOTARY);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        notarization::notarize(
            b"hash1".to_string(),
            b"extraction_licence".to_string(),
            @0x1,
            &clock,
            scenario.ctx(),
        );
        notarization::notarize(
            b"hash2".to_string(),
            b"export_permit".to_string(),
            @0x1,
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(NOTARY);
    {
        let doc1 = scenario.take_from_sender<NotarizedDoc>();
        let doc2 = scenario.take_from_sender<NotarizedDoc>();
        assert!(notarization::verify(&doc1, b"hash1".to_string()) || notarization::verify(&doc1, b"hash2".to_string()));
        assert!(notarization::verify(&doc2, b"hash1".to_string()) || notarization::verify(&doc2, b"hash2".to_string()));
        ts::return_to_sender(&scenario, doc1);
        ts::return_to_sender(&scenario, doc2);
    };
    scenario.end();
}
