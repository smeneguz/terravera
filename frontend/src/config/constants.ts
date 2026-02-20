export const NETWORK = (import.meta.env.VITE_NETWORK || 'testnet') as 'testnet' | 'mainnet';
export const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://api.testnet.iota.cafe:443';
export const FAUCET_URL = 'https://faucet.testnet.iota.cafe';
export const EXPLORER_URL = 'https://explorer.iota.org';
export const CLOCK_OBJECT_ID = '0x6';

export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID || '0xcc396789a9dbc4556d86ea19351f21b819c01a2ef9d885a020b569761394298c';
export const PASSPORT_REGISTRY_ID = import.meta.env.VITE_PASSPORT_REGISTRY_ID || '0xb1197ffdc8a414297f1f917b9796591de5b3bddaf58dd9e466fbb137a4505c0c';

export const MINERAL_TYPES = ['cobalt', 'lithium', 'tantalum', 'nickel', 'tin'] as const;

export const STAGE_NAMES: Record<number, string> = {
  0: 'Extracted',
  1: 'Processed',
  2: 'Shipped',
  3: 'Delivered',
  4: 'Manufactured',
};

export const STAGE_COLORS: Record<number, string> = {
  0: 'bg-amber-500',
  1: 'bg-blue-500',
  2: 'bg-purple-500',
  3: 'bg-green-500',
  4: 'bg-emerald-700',
};

export const DOC_TYPES = [
  'extraction_licence',
  'assay_report',
  'export_permit',
  'transport_waybill',
  'refinery_certificate',
  'oecd_audit',
] as const;

export const GAS_BUDGET = 10_000_000;

export function explorerObjectUrl(objectId: string): string {
  return `${EXPLORER_URL}/object/${objectId}?network=${NETWORK}`;
}
