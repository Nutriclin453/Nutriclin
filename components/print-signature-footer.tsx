'use client';

import React from 'react';
import { PROFESSIONAL_SIGNATURE_DATA_URI } from '@/lib/pdf-signature-data';

interface PrintSignatureFooterProps {
  description?: string;
}

export function PrintSignatureFooter({
  description = 'Documento clínico gerado digitalmente pelo sistema CRN Nutrição.'
}: PrintSignatureFooterProps) {
  return (
    <div className="pt-8 mt-8 flex justify-between items-end border-t border-[#e2e8f0] text-xs text-[#94a3b8] [page-break-inside:avoid]">
      <div className="space-y-0.5">
        <p>{description}</p>
        <p>© 2026 CRN Nutrição - Dr. Antônio Feitoza.</p>
      </div>
      <div className="flex flex-col items-center w-56 shrink-0">
        <img
          src={PROFESSIONAL_SIGNATURE_DATA_URI}
          alt="Assinatura do Profissional Dr. Antônio Feitoza"
          className="h-12 w-auto object-contain mb-0.5 select-none pointer-events-none"
          referrerPolicy="no-referrer"
        />
        <div className="w-full border-t border-dashed border-[#94a3b8] pt-1.5 text-center">
          <p className="font-bold text-[#334155] text-xs leading-tight font-sans">Dr. Antônio Feitoza</p>
          <p className="text-[10px] font-medium text-[#64748b] leading-tight mt-0.5 font-sans">Assinatura do Profissional</p>
        </div>
      </div>
    </div>
  );
}
