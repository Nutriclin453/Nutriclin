'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingCart, Share2, Printer, CheckSquare, Square, Loader2 } from 'lucide-react';
import { Meal } from '@/lib/diet-service';
import {
  toPdfSafeText,
  sanitizePdfFilePart,
  fitPdfSingleLine,
  drawPdfClinicHeader,
  drawPdfSignatureFooter,
  triggerPdfDownload
} from '@/lib/pdf-signature';
import { PrintSignatureFooter } from '@/components/print-signature-footer';

interface ShoppingListModalProps {
  isOpen: boolean;
  onClose: () => void;
  meals: Meal[];
  patientName: string;
}

export function ShoppingListModal({ isOpen, onClose, meals, patientName }: ShoppingListModalProps) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const categorizedList = useMemo(() => {
    const proteinas: string[] = [];
    const carboidratos: string[] = [];
    const frutasVeg: string[] = [];
    const gorduras: string[] = [];
    const outros: string[] = [];

    const allItems = meals.flatMap(m => m.items || []);
    const uniqueItems = Array.from(new Set(allItems)).filter(Boolean);

    uniqueItems.forEach(item => {
      const normalized = item.toLowerCase();
      
      // Category 1: Proteins and dairy
      if (
        normalized.includes('ovo') ||
        normalized.includes('clara') ||
        normalized.includes('frango') ||
        normalized.includes('carne') ||
        normalized.includes('bife') ||
        normalized.includes('patinho') ||
        normalized.includes('boi') ||
        normalized.includes('alcatra') ||
        normalized.includes('peixe') ||
        normalized.includes('tilapia') ||
        normalized.includes('tilápia') ||
        normalized.includes('salmão') ||
        normalized.includes('salmao') ||
        normalized.includes('atum') ||
        normalized.includes('lombo') ||
        normalized.includes('suíno') ||
        normalized.includes('suino') ||
        normalized.includes('leite') ||
        normalized.includes('queijo') ||
        normalized.includes('cottage') ||
        normalized.includes('mussarela') ||
        normalized.includes('ricota') ||
        normalized.includes('requeijão') ||
        normalized.includes('requeijao') ||
        normalized.includes('iogurte') ||
        normalized.includes('whey') ||
        normalized.includes('suplemento de proteína') ||
        normalized.includes('presunto') ||
        normalized.includes('peru')
      ) {
        proteinas.push(item);
      }
      // Category 2: Carbs & Grains
      else if (
        normalized.includes('arroz') ||
        normalized.includes('pão') ||
        normalized.includes('pao') ||
        normalized.includes('integral') ||
        normalized.includes('macarrão') ||
        normalized.includes('macarrao') ||
        normalized.includes('batata') ||
        normalized.includes('mandioca') ||
        normalized.includes('aipim') ||
        normalized.includes('macaxeira') ||
        normalized.includes('aveia') ||
        normalized.includes('granola') ||
        normalized.includes('tapioca') ||
        normalized.includes('cuscuz') ||
        normalized.includes('crepioca') ||
        normalized.includes('biscoito') ||
        normalized.includes('farinha') ||
        normalized.includes('torrada') ||
        normalized.includes('feijão') ||
        normalized.includes('feijao') ||
        normalized.includes('lentilha') ||
        normalized.includes('milho')
      ) {
        carboidratos.push(item);
      }
      // Category 3: Fruits & Veggies
      else if (
        normalized.includes('banana') ||
        normalized.includes('mamão') ||
        normalized.includes('mamao') ||
        normalized.includes('maçã') ||
        normalized.includes('maca') ||
        normalized.includes('morango') ||
        normalized.includes('uva') ||
        normalized.includes('abacaxi') ||
        normalized.includes('limão') ||
        normalized.includes('limao') ||
        normalized.includes('laranja') ||
        normalized.includes('salada') ||
        normalized.includes('alface') ||
        normalized.includes('tomate') ||
        normalized.includes('brócolis') ||
        normalized.includes('brocolis') ||
        normalized.includes('cenoura') ||
        normalized.includes('vagem') ||
        normalized.includes('rúcula') ||
        normalized.includes('rucula') ||
        normalized.includes('abobrinha') ||
        normalized.includes('berinjela') ||
        normalized.includes('espinafre') ||
        normalized.includes('vegetais') ||
        normalized.includes('legumes')
      ) {
        frutasVeg.push(item);
      }
      // Category 4: Fats (Healthy) & Nuts
      else if (
        normalized.includes('azeite') ||
        normalized.includes('castanha') ||
        normalized.includes('nozes') ||
        normalized.includes('amendoim') ||
        normalized.includes('pasta de amendoim') ||
        normalized.includes('oleaginosas') ||
        normalized.includes('abacate') ||
        normalized.includes('coco') ||
        normalized.includes('manteiga') ||
        normalized.includes('semente') ||
        normalized.includes('chia') ||
        normalized.includes('linhaça') ||
        normalized.includes('linhaca')
      ) {
        gorduras.push(item);
      }
      // Category 5: Others
      else {
        outros.push(item);
      }
    });

    return { proteinas, carboidratos, frutasVeg, gorduras, outros };
  }, [meals]);

  const [copied, setCopied] = useState(false);

  const handleCopyText = () => {
    let text = `🛒 *LISTA DE COMPRAS - DIETA DE ${patientName.toUpperCase()}*\n`;
    text += `_Gerada automaticamente pelo CRM Dr. Antônio Feitoza_\n\n`;

    const { proteinas, carboidratos, frutasVeg, gorduras, outros } = categorizedList;

    if (proteinas.length > 0) {
      text += `🥩 *Proteínas e Laticínios*\n`;
      proteinas.forEach(item => { text += `• [ ] ${item}\n`; });
      text += `\n`;
    }

    if (carboidratos.length > 0) {
      text += `🌾 *Cereais, Carboidratos & Pães*\n`;
      carboidratos.forEach(item => { text += `• [ ] ${item}\n`; });
      text += `\n`;
    }

    if (frutasVeg.length > 0) {
      text += `🍎 *Frutas, Legumes & Hortaliças*\n`;
      frutasVeg.forEach(item => { text += `• [ ] ${item}\n`; });
      text += `\n`;
    }

    if (gorduras.length > 0) {
      text += `🥜 *Gorduras Saudáveis & Oleaginosas*\n`;
      gorduras.forEach(item => { text += `• [ ] ${item}\n`; });
      text += `\n`;
    }

    if (outros.length > 0) {
      text += `📦 *Outros / Suplementos / Temperos*\n`;
      outros.forEach(item => { text += `• [ ] ${item}\n`; });
      text += `\n`;
    }

    text += `_Lembre-se de priorizar alimentos frescos e manter-se hidratado/a!_`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const jsPdfCtorRef = useRef<typeof import('jspdf').jsPDF | null>(null);

  useEffect(() => {
    let active = true;
    import('jspdf')
      .then((mod) => {
        if (active) jsPdfCtorRef.current = mod.jsPDF;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleItem = (name: string) => {
    setCheckedItems(prev => ({
      ...prev,
      [name]: !prev[name]
    }));
  };

  const totalItemsCount = Object.keys(categorizedList).reduce(
    (acc, key) => acc + (categorizedList as any)[key].length, 
    0
  );

  const handlePrint = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const JsPDFClass = jsPdfCtorRef.current || (await import('jspdf')).jsPDF;
      jsPdfCtorRef.current = JsPDFClass;

      const doc = new JsPDFClass({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const marginX = 14;
      const pageRight = 196;
      const contentWidth = 182;
      const todayFormatted = new Date().toLocaleDateString('pt-BR');

      drawPdfClinicHeader(doc, 'Lista de Compras - Dieta', todayFormatted, marginX, pageRight);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginX, 34, contentWidth, 19, 3, 3, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('PACIENTE', 20, 40);
      doc.text('ITENS NO CARDÁPIO', 145, 40);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(fitPdfSingleLine(doc, patientName || 'Paciente', 118, 11), 20, 47);
      doc.setFontSize(11);
      doc.setTextColor(5, 150, 105);
      doc.text(`${totalItemsCount} itens únicos`, 145, 47);

      let currentY = 59;

      const categoriesMeta: Array<{ key: keyof typeof categorizedList; title: string; color: [number, number, number] }> = [
        { key: 'proteinas', title: 'Proteínas e Laticínios', color: [5, 150, 105] },
        { key: 'carboidratos', title: 'Cereais, Carboidratos e Pães', color: [217, 119, 6] },
        { key: 'frutasVeg', title: 'Frutas, Legumes e Hortaliças', color: [225, 29, 72] },
        { key: 'gorduras', title: 'Gorduras Saudáveis e Oleaginosas', color: [13, 148, 136] },
        { key: 'outros', title: 'Outros / Suplementos / Temperos', color: [79, 70, 229] }
      ];

      if (totalItemsCount === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10);
        doc.setTextColor(148, 163, 184);
        doc.text('Nenhum alimento cadastrado no plano alimentar.', marginX, currentY + 8);
        currentY += 18;
      } else {
        for (const cat of categoriesMeta) {
          const items = categorizedList[cat.key];
          if (!items || items.length === 0) continue;

          const rows = Math.ceil(items.length / 2);
          const cardH = 12 + rows * 6.5 + 3;

          if (currentY + cardH > 250) {
            doc.addPage();
            currentY = 18;
          }

          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.3);
          doc.roundedRect(marginX, currentY, contentWidth, cardH, 2.5, 2.5, 'FD');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(cat.color[0], cat.color[1], cat.color[2]);
          doc.text(toPdfSafeText(cat.title.toUpperCase()), 19, currentY + 6.8);

          doc.setDrawColor(241, 245, 249);
          doc.setLineWidth(0.25);
          doc.line(19, currentY + 9.2, 191, currentY + 9.2);

          items.forEach((item, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const ix = col === 0 ? 19.5 : 107;
            const iy = currentY + 15 + row * 6.5;
            const checked = Boolean(checkedItems[item]);

            doc.setDrawColor(148, 163, 184);
            doc.setLineWidth(0.3);
            doc.rect(ix, iy - 3.1, 3.3, 3.3);
            if (checked) {
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(7.5);
              doc.setTextColor(5, 150, 105);
              doc.text('X', ix + 0.65, iy - 0.5);
            }

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(checked ? 148 : 30, checked ? 163 : 41, checked ? 184 : 59);
            doc.text(fitPdfSingleLine(doc, item, 78, 8.5), ix + 5.2, iy - 0.3);
          });

          currentY += cardH + 4;
        }
      }

      drawPdfSignatureFooter(
        doc,
        currentY,
        'Lista de compras nutricional gerada pelo sistema CRN Nutrição.',
        marginX,
        pageRight
      );

      const fileName = `lista_compras_${sanitizePdfFilePart(patientName)}_${new Date().toLocaleDateString('en-CA')}.pdf`;
      triggerPdfDownload(doc, fileName);
    } catch (err) {
      console.error('Erro ao gerar PDF da lista de compras:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm print:hidden"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-surface-container border border-outline-variant rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] print:max-h-none print:shadow-none print:border-none print:inset-0 print:absolute print:w-full print:bg-white print:text-black"
          >
            {/* Header */}
            <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-dim/30 print:hidden">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-xl text-primary border border-primary/20">
                  <ShoppingCart size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-on-surface">Lista de Compras Inteligente</h2>
                  <p className="text-xs text-on-surface-variant font-medium">Cardápio do Paciente: <span className="text-primary font-bold">{patientName}</span></p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-surface-container-high rounded-full transition-colors text-on-surface-variant"
              >
                <X size={20} />
              </button>
            </div>

            {/* Print Header */}
            <div className="hidden print:block p-8 border-b border-slate-200 bg-white">
              <h1 className="text-2xl font-black text-slate-800 tracking-tight text-center uppercase">Lista de Compras</h1>
              <p className="text-sm font-bold text-slate-600 text-center mt-1">Plano Alimentar Prescrito - {patientName}</p>
              <p className="text-xs text-slate-400 text-center mt-2">Dr. Antônio Feitoza - CRN Nutrição</p>
            </div>

            {/* List Body */}
            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-surface-container print:bg-white print:overflow-visible">
              {totalItemsCount === 0 ? (
                <div className="text-center py-12 text-on-surface-variant">
                  <ShoppingCart size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="font-bold text-sm">Nenhum alimento foi detectado neste cardápio.</p>
                  <p className="text-xs">Cadastre os alimentos nas refeições do plano alimentar primeiro.</p>
                </div>
              ) : (
                <>
                  {/* Category Sections */}
                  {Object.entries(categorizedList).map(([key, items]) => {
                    if (items.length === 0) return null;

                    let title = '';
                    let emoji = '';
                    let color = '';

                    if (key === 'proteinas') {
                      title = 'Proteínas e Laticínios';
                      emoji = '🥩';
                      color = 'text-emerald-500';
                    } else if (key === 'carboidratos') {
                      title = 'Cereais, Carboidratos & Pães';
                      emoji = '🌾';
                      color = 'text-amber-500';
                    } else if (key === 'frutasVeg') {
                      title = 'Frutas, Legumes & Hortaliças';
                      emoji = '🍎';
                      color = 'text-rose-500';
                    } else if (key === 'gorduras') {
                      title = 'Gorduras Saudáveis & Oleaginosas';
                      emoji = '🥜';
                      color = 'text-teal-500';
                    } else {
                      title = 'Outros / Suplementos / Temperos';
                      emoji = '📦';
                      color = 'text-indigo-500';
                    }

                    return (
                      <div key={key} className="space-y-3 [page-break-inside:avoid] border border-outline-variant/30 bg-surface-dim/20 p-4 rounded-xl print:border-none print:p-0">
                        <h3 className="text-xs font-black uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5 print:text-slate-800 print:text-sm print:font-bold">
                          <span>{emoji}</span>
                          <span className={color}>{title}</span>
                          <span className="text-[10px] text-on-surface-variant/75 font-bold print:hidden">({items.length})</span>
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-1">
                          {items.map((item, idx) => {
                            const isChecked = checkedItems[item] || false;
                            return (
                              <div 
                                key={idx}
                                onClick={() => toggleItem(item)}
                                className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer border transition-all select-none print:border-none print:p-1 ${
                                  isChecked 
                                  ? 'bg-primary/5 border-primary/20 text-on-surface/50 line-through' 
                                  : 'bg-surface-container-high/40 border-outline-variant/20 hover:border-primary/20 text-on-surface'
                                }`}
                              >
                                <span className="text-primary shrink-0 print:border print:border-slate-300 print:w-4 print:h-4 print:rounded">
                                  {isChecked ? (
                                    <CheckSquare size={16} className="print:hidden" />
                                  ) : (
                                    <Square size={16} className="print:hidden" />
                                  )}
                                </span>
                                <span className="text-xs font-semibold truncate leading-none print:text-black">{item}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              <div className="hidden print:block pt-4 bg-white">
                <PrintSignatureFooter description="Lista de compras nutricional gerada pelo sistema CRN Nutrição." />
              </div>
            </div>

            {/* Footer Control Bar */}
            <div className="p-6 border-t border-outline-variant bg-surface-dim/30 flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
              <p className="text-xs font-bold text-on-surface-variant">
                Total de <span className="text-primary font-black">{totalItemsCount}</span> itens únicos detectados
              </p>
              
              <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-end">
                <button 
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-on-surface-variant hover:bg-surface-dim transition-all mr-auto md:mr-0"
                >
                  Fechar
                </button>

                <button 
                  onClick={handleCopyText}
                  className="bg-surface-container-highest border border-outline-variant text-on-surface px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-surface-dim transition-all"
                >
                  <Share2 size={14} className="text-primary" />
                  {copied ? 'Copiado!' : 'Compartilhar (WhatsApp)'}
                </button>

                <button 
                  type="button"
                  onClick={handlePrint}
                  disabled={isGeneratingPdf}
                  className="bg-primary text-on-primary px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-primary/20 transition-all disabled:opacity-60"
                >
                  {isGeneratingPdf ? <Loader2 size={14} className="animate-spin" /> : <Printer size={14} />}
                  {isGeneratingPdf ? 'Gerando PDF...' : 'Imprimir PDF'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
