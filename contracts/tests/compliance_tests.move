#[test_only]
module terravera::compliance_tests;

use iota::test_scenario::{Self as ts};
use iota::clock;
use terravera::compliance::{Self, ComplianceCertificate};

const CERTIFIER: address = @0xE;

#[test]
fun test_issue_fully_compliant_certificate() {
    let mut scenario = ts::begin(CERTIFIER);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        compliance::issue_certificate(
            @0x1,
            true, true, true, true, true,
            true,
            b"audit_report_hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(CERTIFIER);
    {
        let cert = scenario.take_from_sender<ComplianceCertificate>();
        assert!(compliance::is_fully_compliant(&cert));
        assert!(compliance::verify_certificate(&cert, b"audit_report_hash".to_string()));
        ts::return_to_sender(&scenario, cert);
    };
    scenario.end();
}

#[test]
fun test_partial_compliance() {
    let mut scenario = ts::begin(CERTIFIER);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        compliance::issue_certificate(
            @0x2,
            true, true, false, false, false,
            true,
            b"partial_hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(CERTIFIER);
    {
        let cert = scenario.take_from_sender<ComplianceCertificate>();
        assert!(!compliance::is_fully_compliant(&cert));
        ts::return_to_sender(&scenario, cert);
    };
    scenario.end();
}

#[test]
fun test_verify_wrong_hash() {
    let mut scenario = ts::begin(CERTIFIER);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        compliance::issue_certificate(
            @0x3,
            true, true, true, true, true,
            true,
            b"correct_hash".to_string(),
            &clock,
            scenario.ctx(),
        );
        clock.destroy_for_testing();
    };
    scenario.next_tx(CERTIFIER);
    {
        let cert = scenario.take_from_sender<ComplianceCertificate>();
        assert!(!compliance::verify_certificate(&cert, b"wrong_hash".to_string()));
        ts::return_to_sender(&scenario, cert);
    };
    scenario.end();
}
