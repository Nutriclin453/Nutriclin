'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Save, 
  RefreshCw, 
  Scale, 
  Activity, 
  Info,
  Trash2,
  Loader2,
  TrendingUp,
  Edit,
  Printer,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  LineChart,
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer,
  TooltipProps
} from 'recharts';
import { EvaluationService, Skinfolds, Evaluation } from '@/lib/evaluation-service';
import { Patient, PatientService } from '@/lib/patient-service';
import { useAuth } from '@/components/supabase-provider';
import { DashboardLayout } from '@/components/dashboard-layout';
import { setForceMock } from '@/lib/mock-db';
import {
  toPdfSafeText,
  sanitizePdfFilePart,
  fitPdfSingleLine,
  drawPdfClinicHeader,
  drawPdfSignatureFooter,
  triggerPdfDownload
} from '@/lib/pdf-signature';
import { PrintSignatureFooter } from '@/components/print-signature-footer';

const MOTIVATION_IMAGE = "https://lh3.googleusercontent.com/aida-public/AB6AXuDlLkbKAEgfjjKKsfGrf4TsLRIKnNSZgRCz1jdY3kztNZUeJevwzkrHVGqZVDF1d3fYcPZZZPZblmdeskGjD4LQmLX2rZOIdZaUsNBt0FzFfXFdbTOj6IUe4qB95WrwNXJrv-X_QBSyEFrkRh8dH0kBY5edhaTTtCOA7R0qWVojNlhDSTiVxPKAK1ivsmHAa4D3nPoYZvuOuWAVSfuSCV4xcBO3fKgUjq6JMtwMH_eDT8yePdHYDogpUaCb-mR2MsSkK2phWXmT6457";

export default function Avaliacoes() {
  const { user, loading: authLoading } = useAuth();
  
  // Form State
  const [patientName, setPatientName] = useState('');
  const [weight, setWeight] = useState<number | ''>('');
  const [height, setHeight] = useState<number | ''>('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [objective, setObjective] = useState('');
  const [waist, setWaist] = useState<number | ''>('');
  const [abdominal, setAbdominal] = useState<number | ''>('');
  const [neck, setNeck] = useState<number | ''>('');
  const [attendanceNote, setAttendanceNote] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [folds, setFolds] = useState<Skinfolds>({});
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('en-CA'));

  // UI State
  const [loading, setLoading] = useState(false);
  const [deletingEvalId, setDeletingEvalId] = useState<string | null>(null);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [selectedComparisons, setSelectedComparisons] = useState<Evaluation[]>([]);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const jsPdfCtorRef = useRef<typeof import('jspdf').jsPDF | null>(null);

  // Derived Values (BMI & TDEE)
  const bmiValue = (() => {
    if (weight && height) {
      const heightM = Number(height) / 100;
      return (Number(weight) / (heightM * heightM)).toFixed(1);
    }
    return '--.-';
  })();

  const tdeeValue = (() => {
    if (weight && height && age) {
      let bmr;
      if (gender === 'male') {
        bmr = (10 * Number(weight)) + (6.25 * Number(height)) - (5 * Number(age)) + 5;
      } else {
        bmr = (10 * Number(weight)) + (6.25 * Number(height)) - (5 * Number(age)) - 161;
      }
      return Math.round(bmr * 1.375).toLocaleString(); // Sedentário/Levemente ativo
    }
    return '----';
  })();

  const bodyFatValue = (() => {
    const { tricipital, subescapular, subaxilar, peitoral, abdomen, suprailiaca, coxa } = folds;
    if (tricipital && subescapular && subaxilar && peitoral && abdomen && suprailiaca && coxa && age) {
      const sum7 = tricipital + subescapular + subaxilar + peitoral + abdomen + suprailiaca + coxa;
      let density;
      if (gender === 'male') {
        density = 1.112 - (0.00043499 * sum7) + (0.00000055 * sum7 * sum7) - (0.00028826 * Number(age));
      } else {
        density = 1.097 - (0.00046971 * sum7) + (0.00000056 * sum7 * sum7) - (0.00012828 * Number(age));
      }
      const bf = ((4.95 / density) - 4.50) * 100;
      return bf.toFixed(1);
    }
    return '--.-';
  })();

  const bodyComposition = React.useMemo(() => {
    const { tricipital, subescapular, subaxilar, peitoral, abdomen, suprailiaca, coxa } = folds;
    if (tricipital && subescapular && subaxilar && peitoral && abdomen && suprailiaca && coxa && age && weight) {
      const sum7 = tricipital + subescapular + subaxilar + peitoral + abdomen + suprailiaca + coxa;
      let density = 0;
      if (gender === 'male') {
        density = 1.112 - (0.00043499 * sum7) + (0.00000055 * sum7 * sum7) - (0.00028826 * Number(age));
      } else {
        density = 1.097 - (0.00046971 * sum7) + (0.00000056 * sum7 * sum7) - (0.00012828 * Number(age));
      }
      const bf = ((4.95 / density) - 4.50) * 100;
      const fatKg = Number(weight) * (bf / 100);
      const leanKg = Number(weight) - fatKg;
      const leanPct = 100 - bf;

      return {
        hasData: true,
        density: density.toFixed(4),
        bf: bf.toFixed(1),
        fatKg: fatKg.toFixed(1),
        leanKg: leanKg.toFixed(1),
        leanPct: leanPct.toFixed(1)
      };
    }
    return {
      hasData: false,
      density: '--.----',
      bf: '--.-',
      fatKg: '--.-',
      leanKg: '--.-',
      leanPct: '--.-'
    };
  }, [folds, age, weight, gender]);

  const fetchEvaluations = async (retryCount = 0) => {
    setFetchLoading(true);
    setErrorMsg('');
    try {
      const data = await EvaluationService.getAll();
      setEvaluations(data || []);
    } catch (error: any) {
      console.error(error);
      const msg = error?.message || String(error);
      if ((msg.includes('Failed to fetch') || msg.includes('fetch') || msg.includes('network') || msg.includes('TypeError')) && retryCount < 1) {
        setForceMock(true);
        setTimeout(() => {
          fetchEvaluations(retryCount + 1);
        }, 50);
        return;
      }
      setErrorMsg(msg);
    } finally {
      setFetchLoading(false);
    }
  };

  const fetchPatients = async (retryCount = 0) => {
    setLoadingPatients(true);
    try {
      const data = await PatientService.getAll();
      setPatients(data || []);
    } catch (error: any) {
      console.error("Error fetching patients:", error);
      const msg = error?.message || String(error);
      if ((msg.includes('Failed to fetch') || msg.includes('fetch') || msg.includes('network') || msg.includes('TypeError')) && retryCount < 1) {
        setForceMock(true);
        setTimeout(() => {
          fetchPatients(retryCount + 1);
        }, 50);
        return;
      }
      setErrorMsg(msg);
    } finally {
      setLoadingPatients(false);
    }
  };

  useEffect(() => {
    let active = true;
    import('jspdf')
      .then((mod) => {
        if (active) {
          jsPdfCtorRef.current = mod.jsPDF;
        }
      })
      .catch(() => {
        // Fallback dynamic import will run on click if needed
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      fetchEvaluations();
      fetchPatients();
    }
  }, [user]);

  const generateSignedEvaluationPdf = async (): Promise<string> => {
    const JsPDFClass = jsPdfCtorRef.current || (await import('jspdf')).jsPDF;
    jsPdfCtorRef.current = JsPDFClass;

    const formattedDate = (() => {
      if (!selectedDate) return new Date().toLocaleDateString('pt-BR');
      const parsed = new Date(`${selectedDate}T12:00:00`);
      return isNaN(parsed.getTime()) ? new Date().toLocaleDateString('pt-BR') : parsed.toLocaleDateString('pt-BR');
    })();

    const doc = new JsPDFClass({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const marginX = 14;
    const pageRight = 196;
    const contentWidth = 182;

    // 1. Header
    drawPdfClinicHeader(doc, 'Ficha de Avaliação Antropométrica', formattedDate, marginX, pageRight);

    // 2. Patient Details Card
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, 34, contentWidth, 31, 3, 3, 'FD');

    const drawFieldLabel = (label: string, x: number, y: number) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(toPdfSafeText(label.toUpperCase()), x, y);
    };

    drawFieldLabel('Paciente', 20, 40.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(fitPdfSingleLine(doc, patientName || 'Paciente', 64, 11), 20, 46);

    drawFieldLabel('Gênero', 88, 40.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(gender === 'male' ? 'Masculino' : 'Feminino', 88, 46);

    drawFieldLabel('Idade', 144, 40.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(age ? `${age} anos` : '-', 144, 46);

    drawFieldLabel('Objetivo', 20, 54);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(fitPdfSingleLine(doc, objective || '-', 118, 10), 20, 59.5);

    drawFieldLabel('Data do Atendimento', 144, 54);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(toPdfSafeText(formattedDate), 144, 59.5);

    // Helper for 5-column KPI rows
    const drawFiveMetricSection = (
      topY: number,
      sectionTitle: string,
      metrics: Array<{ label: string; value: string; color: [number, number, number] }>
    ) => {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginX, topY, contentWidth, 33, 3, 3, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(toPdfSafeText(sectionTitle.toUpperCase()), 19, topY + 6.5);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.line(19, topY + 9, 191, topY + 9);

      const boxGap = 2.5;
      const boxW = (172 - boxGap * 4) / 5;
      const boxH = 17.5;
      const boxY = topY + 12;

      metrics.forEach((metric, idx) => {
        const bx = 19 + idx * (boxW + boxGap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.roundedRect(bx, boxY, boxW, boxH, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.3);
        doc.setTextColor(148, 163, 184);
        doc.text(toPdfSafeText(metric.label.toUpperCase()), bx + boxW / 2, boxY + 6, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(metric.color[0], metric.color[1], metric.color[2]);
        const fittedVal = fitPdfSingleLine(doc, metric.value, boxW - 3, 10);
        doc.text(fittedVal, bx + boxW / 2, boxY + 13, { align: 'center' });
      });
    };

    // 3. Anthropometric & Energy Expenditure Results
    drawFiveMetricSection(70, 'Dados Antropométricos e Gasto Energético', [
      { label: 'Peso Atual', value: weight ? `${weight} kg` : '-', color: [30, 41, 59] },
      { label: 'Altura', value: height ? `${height} cm` : '-', color: [30, 41, 59] },
      { label: 'IMC', value: bmiValue !== '--.-' ? `${bmiValue} kg/m²` : '-', color: [4, 120, 87] },
      { label: 'Gordura (BF)', value: bodyFatValue !== '--.-' ? `${bodyFatValue}%` : '-', color: [6, 95, 70] },
      { label: 'Gasto Diário', value: tdeeValue !== '----' ? `${tdeeValue} kcal` : '-', color: [30, 41, 59] }
    ]);

    // 4. Body Composition Results
    drawFiveMetricSection(108, 'Resultados da Composição Corporal', [
      {
        label: 'Densidade Corp.',
        value: bodyComposition.density !== '--.----' ? `${bodyComposition.density} g/cm³` : '-',
        color: [30, 41, 59]
      },
      {
        label: '% Gordura (%BF)',
        value: bodyComposition.bf !== '--.-' ? `${bodyComposition.bf}%` : '-',
        color: [225, 29, 72]
      },
      {
        label: 'Gordura Abs.',
        value: bodyComposition.fatKg !== '--.-' ? `${bodyComposition.fatKg} kg` : '-',
        color: [180, 83, 9]
      },
      {
        label: 'Massa Magra',
        value: bodyComposition.leanKg !== '--.-' ? `${bodyComposition.leanKg} kg` : '-',
        color: [4, 120, 87]
      },
      {
        label: '% Massa Magra',
        value: bodyComposition.leanPct !== '--.-' ? `${bodyComposition.leanPct}%` : '-',
        color: [6, 95, 70]
      }
    ]);

    // 5. Two Side-by-Side Tables: Perímetros & Dobras Cutâneas
    const tablesY = 146;
    const tablesH = 70;
    const halfW = 88.5;
    const rightCardX = marginX + halfW + 5;

    // Left Card: Perímetros e Medidas
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, tablesY, halfW, tablesH, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfSafeText('PERÍMETROS E MEDIDAS'), 19, tablesY + 6.5);
    doc.line(19, tablesY + 9, 97.5, tablesY + 9);

    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(toPdfSafeText('REGIÃO CORPORAL'), 19, tablesY + 14.5);
    doc.text(toPdfSafeText('CIRCUNFERÊNCIA (CM)'), 97.5, tablesY + 14.5, { align: 'right' });

    const perimeterRows = [
      { label: 'Cintura', val: waist ? `${waist} cm` : '-' },
      { label: 'Abdominal', val: abdominal ? `${abdominal} cm` : '-' },
      { label: 'Pescoço', val: neck ? `${neck} cm` : '-' }
    ];

    perimeterRows.forEach((row, idx) => {
      const ry = tablesY + 23 + idx * 10;
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(19, ry - 5.5, 97.5, ry - 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text(toPdfSafeText(row.label), 19, ry);

      doc.setTextColor(15, 23, 42);
      doc.text(toPdfSafeText(row.val), 97.5, ry, { align: 'right' });
    });

    // Right Card: Dobras Cutâneas
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(rightCardX, tablesY, halfW, tablesH, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfSafeText('DOBRAS CUTÂNEAS'), rightCardX + 5, tablesY + 6.5);
    doc.line(rightCardX + 5, tablesY + 9, rightCardX + halfW - 5, tablesY + 9);

    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(toPdfSafeText('DOBRA CUTÂNEA'), rightCardX + 5, tablesY + 14.5);
    doc.text(toPdfSafeText('ESPESSURA (MM)'), rightCardX + halfW - 5, tablesY + 14.5, { align: 'right' });

    const foldRows = [
      { label: 'Tricipital', val: folds.tricipital ? `${folds.tricipital} mm` : '-' },
      { label: 'Subescapular', val: folds.subescapular ? `${folds.subescapular} mm` : '-' },
      { label: 'Subaxilar', val: folds.subaxilar ? `${folds.subaxilar} mm` : '-' },
      { label: 'Peitoral', val: folds.peitoral ? `${folds.peitoral} mm` : '-' },
      { label: 'Abdômen', val: folds.abdomen ? `${folds.abdomen} mm` : '-' },
      { label: 'Suprailíaca', val: folds.suprailiaca ? `${folds.suprailiaca} mm` : '-' },
      { label: 'Coxa', val: folds.coxa ? `${folds.coxa} mm` : '-' }
    ];

    foldRows.forEach((row, idx) => {
      const ry = tablesY + 21.5 + idx * 7.2;
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(rightCardX + 5, ry - 4.5, rightCardX + halfW - 5, ry - 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(toPdfSafeText(row.label), rightCardX + 5, ry);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(toPdfSafeText(row.val), rightCardX + halfW - 5, ry, { align: 'right' });
    });

    let currentY = tablesY + tablesH + 5;

    // 6. Optional Attendance Notes (auto-paginating if long)
    const trimmedNote = attendanceNote.trim();
    if (trimmedNote) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const safeNoteLines: string[] = doc.splitTextToSize(toPdfSafeText(trimmedNote), 172);
      const lineStep = 4.6;
      const neededCardH = Math.max(18, 13 + safeNoteLines.length * lineStep);

      if (currentY + neededCardH + 28 > 286) {
        doc.addPage();
        currentY = 16;
      }

      const maxCardHOnPage = Math.min(neededCardH, 250 - currentY);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginX, currentY, contentWidth, maxCardHOnPage, 3, 3, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(toPdfSafeText('ANOTAÇÕES E OBSERVAÇÕES DO ATENDIMENTO'), 19, currentY + 6.5);
      doc.line(19, currentY + 9, 191, currentY + 9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);

      let lineY = currentY + 14.5;
      for (const line of safeNoteLines) {
        if (lineY > 246) {
          doc.addPage();
          currentY = 16;
          lineY = 22;
        }
        doc.text(line, 19, lineY);
        lineY += lineStep;
      }
      currentY = Math.max(currentY + maxCardHOnPage, lineY + 3);
    }

    // 7. Footer & Professional Signature
    drawPdfSignatureFooter(
      doc,
      currentY,
      'Documento antropométrico gerado digitalmente pelo sistema CRN Nutrição.',
      marginX,
      pageRight
    );

    const patientSlug = sanitizePdfFilePart(patientName);
    const dateSlug = selectedDate || new Date().toLocaleDateString('en-CA');
    const fileName = `avaliacao_${patientSlug}_${dateSlug}.pdf`;
    triggerPdfDownload(doc, fileName);
    return fileName;
  };

  const handlePrintPdf = async () => {
    if (!patientName || isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    setPdfFeedback(null);

    try {
      const fileName = await generateSignedEvaluationPdf();
      setPdfFeedback({
        type: 'success',
        message: `PDF "${fileName}" assinado e salvo com sucesso.`
      });
    } catch (err: any) {
      console.error('Erro ao gerar PDF da avaliação:', err);
      setPdfFeedback({
        type: 'error',
        message: 'Não foi possível gerar o arquivo PDF. Verifique os dados preenchidos e tente novamente.'
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleSave = async () => {
    if (!weight || !height) {
      setPdfFeedback({
        type: 'error',
        message: 'Por favor, preencha o peso e a altura antes de salvar a avaliação.'
      });
      return;
    }
    
    try {
      setLoading(true);
      try {
        await generateSignedEvaluationPdf();
      } catch (pdfErr) {
        console.error('PDF Generation Error:', pdfErr);
      }

      const evaluationData = {
        patientName,
        gender,
        weight: Number(weight),
        height: Number(height),
        age: age ? Number(age) : undefined,
        objective,
        waist: waist ? Number(waist) : undefined,
        abdominal: abdominal ? Number(abdominal) : undefined,
        neck: neck ? Number(neck) : undefined,
        skinfolds: folds,
        bmi: Number(bmiValue),
        bodyFat: bodyFatValue !== '--.-' ? Number(bodyFatValue) : undefined,
        tdee: Number(tdeeValue.replace(/\./g, '')),
        attendanceNote,
        createdAt: selectedDate
      };
      
      if (isEditing && editingId) {
        await EvaluationService.update(editingId, evaluationData);
        setPdfFeedback({ type: 'success', message: 'Avaliação atualizada e PDF assinado salvo com sucesso!' });
      } else {
        await EvaluationService.create(evaluationData);
        setPdfFeedback({ type: 'success', message: 'Avaliação registrada e PDF assinado salvo com sucesso!' });
      }
      
      // Clear form
      setWeight('');
      setHeight('');
      setAge('');
      setObjective('');
      setWaist('');
      setAbdominal('');
      setNeck('');
      setFolds({});
      setAttendanceNote('');
      setSelectedComparisons([]);
      setIsEditing(false);
      setEditingId(null);
      
      await fetchEvaluations();
    } catch (error: any) {
      console.error("Save error:", error);
      setPdfFeedback({ type: 'error', message: 'Erro ao salvar avaliação: ' + (error?.message || String(error)) });
    } finally {
      setLoading(false);
    }
  };

  const handleClearForm = () => {
    setWeight('');
    setHeight('');
    setAge('');
    setObjective('');
    setWaist('');
    setAbdominal('');
    setNeck('');
    setFolds({});
    setAttendanceNote('');
    setSelectedComparisons([]);
    setSelectedDate(new Date().toLocaleDateString('en-CA'));
    setIsEditing(false);
    setEditingId(null);
    setPdfFeedback(null);
  };

  const handleLoadEvaluation = (ev: Evaluation) => {
    setPatientName(ev.patientName || '');
    setGender(ev.gender || 'male');
    setWeight(ev.weight || '');
    setHeight(ev.height || '');
    setAge(ev.age || '');
    setObjective(ev.objective || '');
    setWaist(ev.waist || '');
    setAbdominal(ev.abdominal || '');
    setNeck(ev.neck || '');
    setFolds(ev.skinfolds || {});
    setAttendanceNote(ev.attendanceNote || '');
    if (ev.createdAt && typeof ev.createdAt.toDate === 'function') {
      setSelectedDate(ev.createdAt.toDate().toLocaleDateString('en-CA'));
    } else if (ev.createdAt) {
      try {
        setSelectedDate(new Date(ev.createdAt as string).toLocaleDateString('en-CA'));
      } catch (e) {
        setSelectedDate(new Date().toLocaleDateString('en-CA'));
      }
    } else {
      setSelectedDate(new Date().toLocaleDateString('en-CA'));
    }
  };

  const handleEdit = (ev: Evaluation) => {
    setIsEditing(true);
    setEditingId(ev.id || null);
    handleLoadEvaluation(ev);
  };

  const handleDelete = async (id: string | undefined) => {
    if (!id) return;
    
    try {
      await EvaluationService.delete(id);
      setEvaluations(prev => prev.filter(ev => ev.id !== id));
      fetchEvaluations();
    } catch (error) {
      console.error(error);
    }
  };

  const handleSelect = (ev: Evaluation) => {
    let next = [...selectedComparisons];
    const exists = next.findIndex(e => e.id === ev.id);
    if (exists !== -1) {
      next.splice(exists, 1);
    } else {
      if (next.length >= 2) next = [next[1], ev];
      else next.push(ev);
    }
    setSelectedComparisons(next);
    handleLoadEvaluation(ev);
  };

  const getEvaluationTime = (ev: any): number => {
    if (!ev || !ev.createdAt) return 0;
    if (typeof ev.createdAt.toDate === 'function') {
      return ev.createdAt.toDate().getTime();
    }
    const t = new Date(ev.createdAt).getTime();
    return isNaN(t) ? 0 : t;
  };

  const tableEvaluations = React.useMemo(() => {
    if (!patientName) return [];
    return evaluations
      .filter(ev => ev.patientName === patientName)
      .sort((a, b) => getEvaluationTime(b) - getEvaluationTime(a));
  }, [evaluations, patientName]);

  // Derived data for chart
  const patientEvaluations = React.useMemo(() => {
    if (selectedComparisons.length === 2) {
      return [...selectedComparisons].sort((a, b) => getEvaluationTime(a) - getEvaluationTime(b));
    }
    
    return evaluations
      .filter(ev => ev.patientName === patientName && patientName !== '')
      .sort((a, b) => getEvaluationTime(a) - getEvaluationTime(b));
  }, [evaluations, patientName, selectedComparisons]);

  const chartData = patientEvaluations.map(ev => {
    let d: Date | null = null;
    const rawCreatedAt = ev.createdAt ?? (ev as any).created_at;
    if (rawCreatedAt) {
      if (typeof rawCreatedAt.toDate === 'function') {
        d = rawCreatedAt.toDate();
      } else {
        const parsed = new Date(rawCreatedAt);
        if (!isNaN(parsed.getTime())) {
          d = parsed;
        }
      }
    }
    
    const dateLabel = d 
      ? (() => {
          const day = d.getDate().toString().padStart(2, '0');
          const month = d.toLocaleDateString('pt-BR', { month: 'short' }).slice(0, 3);
          const formattedMonth = month.charAt(0).toUpperCase() + month.slice(1).replace('.', '');
          return `${day}/${formattedMonth}`;
        })()
      : 'ND';

    const rawWeight = ev.weight ?? (ev as any).weight ?? (ev as any).peso;
    const parsedWeight = rawWeight !== undefined && rawWeight !== null ? Number(rawWeight) : 0;

    const rawBF = ev.bodyFat ?? (ev as any).body_fat ?? (ev as any).bf ?? (ev as any).gordura ?? (ev as any).percentualGordura;
    const parsedBF = rawBF !== undefined && rawBF !== null ? Number(Number(rawBF).toFixed(1)) : 0;

     return {
      date: dateLabel,
      data: dateLabel,
      peso: parsedWeight,
      bf: parsedBF,
      fullDate: d ? d.toLocaleDateString('pt-BR') : ''
    };
  });

  const handleFoldChange = (field: keyof Skinfolds, value: string) => {
    setFolds(prev => ({
      ...prev,
      [field]: value === '' ? undefined : Number(value)
    }));
  };

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Loader2 className="animate-spin text-primary" size={48} />
          <p className="text-sm font-bold text-on-surface-variant uppercase tracking-widest animate-pulse">Sincronizando avaliações...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8 print:hidden"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-on-surface">Formulário de Avaliação Nutricional</h1>
                <p className="text-on-surface-variant text-sm mt-1">Registre uma nova sessão antropométrica e de composição corporal.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button 
                  id="btn-imprimir"
                  onClick={handlePrintPdf}
                  disabled={!patientName || isGeneratingPdf}
                  type="button"
                  className="bg-surface-container-high border border-outline-variant text-on-surface px-6 py-3 min-h-[44px] rounded-xl font-bold hover:bg-surface-dim active:scale-95 transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGeneratingPdf ? (
                    <Loader2 size={20} className="animate-spin text-primary shrink-0" />
                  ) : (
                    <Printer size={20} className="text-on-surface-variant shrink-0" />
                  )}
                  <span>{isGeneratingPdf ? 'Gerando PDF...' : 'Imprimir PDF'}</span>
                </button>
                <button 
                  onClick={handleClearForm}
                  type="button"
                  className="bg-surface-container-high border border-outline-variant text-on-surface px-6 py-3 min-h-[44px] rounded-xl font-bold hover:bg-surface-dim active:scale-95 transition-all flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <RefreshCw size={20} className="text-on-surface-variant shrink-0" />
                  Limpar Campos
                </button>
                <button 
                  onClick={handleSave}
                  disabled={loading}
                  className="bg-primary px-6 py-3 min-h-[44px] rounded-xl text-on-primary font-bold hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {loading ? <Loader2 size={20} className="animate-spin shrink-0" /> : <Save size={20} className="shrink-0" />}
                  {isEditing ? 'Atualizar Avaliação' : 'Salvar Avaliação'}
                </button>
              </div>
            </div>

            {pdfFeedback && (
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-sm font-semibold ${
                  pdfFeedback.type === 'success'
                    ? 'bg-surface-container border-primary text-on-surface'
                    : 'bg-surface-container border-error text-error'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {pdfFeedback.type === 'success' ? (
                    <CheckCircle2 size={18} className="text-primary shrink-0" />
                  ) : (
                    <AlertCircle size={18} className="text-error shrink-0" />
                  )}
                  <span>{pdfFeedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfFeedback(null)}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                  aria-label="Fechar aviso"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="bg-error/20 border-l-4 border-error p-4 rounded-r-lg shadow-md mb-6">
                <p className="text-error font-bold text-lg mb-1">Problema de conexão com Supabase</p>
                <p className="text-on-surface-variant text-sm mb-2">{errorMsg}</p>
                {errorMsg.includes('Failed to fetch') ? (
                  <p className="text-on-surface text-sm font-medium">Atenção! Preencha as variáveis <strong>NEXT_PUBLIC_SUPABASE_URL</strong> e <strong>NEXT_PUBLIC_SUPABASE_ANON_KEY</strong> clicando no botão "Environment Variables" (ou "Secrets") na barra de tarefas do AI Studio/Vercel e, após isso, atualize a página.</p>
                ) : (
                  <p className="text-on-surface text-sm font-medium">Se as tabelas não existirem, vá ao painel do Supabase, clique em "SQL Editor", cole o código de <code className="bg-surface-dim px-1 rounded text-primary">supabase/migrations/20240518000000_init.sql</code> e execute.</p>
                )}
              </div>
            )}

            <div id="evaluation-form" className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-8 space-y-8">
                <div className="bg-surface-container p-4 md:p-6 rounded-xl border border-outline-variant grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                   <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Seleção do Paciente</label>
                    <select 
                      value={patientName}
                      onChange={(e) => {
                        const selectedVal = e.target.value;
                        setPatientName(selectedVal);
                        
                        // Clean previous input states first
                        handleClearForm();
                        
                        // Find this patient across the already loaded patients list
                        const matchedPatient = patients.find(p => p.name === selectedVal);
                        if (matchedPatient) {
                          const patientData = matchedPatient as any;

                          // Safely extract weight / peso with robust parsers
                          const wVal = patientData.weight || patientData.peso;
                          if (wVal !== undefined && wVal !== null && wVal !== '') {
                            const numericW = Number(wVal);
                            const parsedW = !isNaN(numericW) ? numericW : parseFloat(String(wVal).replace(',', '.'));
                            if (!isNaN(parsedW) && parsedW > 0) {
                              setWeight(parsedW);
                            }
                          }

                          // Safely extract height / altura with robust parsers
                          const hVal = patientData.height || patientData.altura;
                          if (hVal !== undefined && hVal !== null && hVal !== '') {
                            const numericH = Number(hVal);
                            const parsedH = !isNaN(numericH) ? numericH : parseFloat(String(hVal).replace(',', '.'));
                            if (!isNaN(parsedH) && parsedH > 0) {
                              setHeight(parsedH);
                            }
                          }

                          if (matchedPatient.goal) {
                            setObjective(matchedPatient.goal);
                          }

                          const patientGender = matchedPatient.gender || patientData.genero;
                          if (patientGender) {
                            const stringGender = String(patientGender).toLowerCase().trim();
                            const normalizedGender = (stringGender === 'feminino' || stringGender === 'female' || stringGender.startsWith('fem')) ? 'female' : 'male';
                            setGender(normalizedGender);
                          }
                          
                          const mappedAge = patientData.idade ?? patientData.age;
                          if (mappedAge !== undefined && mappedAge !== null && mappedAge !== '') {
                            const parsedAge = parseInt(String(mappedAge), 10);
                            if (!isNaN(parsedAge) && parsedAge > 0) {
                              setAge(parsedAge);
                            }
                          }
                        }
                      }}
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none disabled:opacity-50"
                      disabled={loadingPatients}
                    >
                      <option value="">{loadingPatients ? 'Carregando pacientes...' : 'Selecione um paciente...'}</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Gênero</label>
                    <div className="flex bg-surface-container-high p-1 rounded-lg border border-outline-variant">
                      <button 
                        onClick={() => setGender('male')}
                        className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${gender === 'male' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}
                      >
                        Masculino
                      </button>
                      <button 
                        onClick={() => setGender('female')}
                        className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${gender === 'female' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}
                      >
                        Feminino
                      </button>
                    </div>
                  </div>
                  <div className="col-span-full space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Objetivo</label>
                    <select 
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none" 
                    >
                      <option value="">Selecione um objetivo...</option>
                      <option value="Hipertrofia">Hipertrofia</option>
                      <option value="Emagrecimento">Emagrecimento</option>
                      <option value="Perda de Gordura (Cutting)">Perda de Gordura (Cutting)</option>
                      <option value="Recomposição Corporal">Recomposição Corporal</option>
                      <option value="Performance Esportiva">Performance Esportiva</option>
                      <option value="Saúde e Bem-estar (Manutenção)">Saúde e Bem-estar (Manutenção)</option>
                      <option value="Ganho de Peso (Bulking)">Ganho de Peso (Bulking)</option>
                      {objective && !["", "Hipertrofia", "Emagrecimento", "Perda de Gordura (Cutting)", "Recomposição Corporal", "Performance Esportiva", "Saúde e Bem-estar (Manutenção)", "Ganho de Peso (Bulking)"].includes(objective) && (
                        <option value={objective}>{objective}</option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Peso (kg)</label>
                    <input 
                      value={weight}
                      onChange={(e) => setWeight(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all font-bold text-primary" 
                      placeholder="0.0" type="number" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Altura (cm)</label>
                    <input 
                      value={height}
                      onChange={(e) => setHeight(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                      placeholder="0" type="number" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Idade</label>
                    <input 
                      value={age}
                      onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                      placeholder="0" type="number" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Data</label>
                    <input 
                      className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                      type="date" 
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="bg-surface-container p-4 md:p-6 rounded-xl border border-outline-variant space-y-4 md:space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h3 className="text-sm font-black text-on-surface uppercase tracking-widest">Perímetros (cm)</h3>
                    <div className="hidden sm:block h-px flex-1 bg-outline-variant mx-4" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Cintura (cm)</label>
                      <input 
                        value={waist}
                        onChange={(e) => setWaist(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                        placeholder="0.0" type="number" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Abdominal (cm)</label>
                      <input 
                        value={abdominal}
                        onChange={(e) => setAbdominal(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                        placeholder="0.0" type="number" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">Pescoço (cm)</label>
                      <input 
                        value={neck}
                        onChange={(e) => setNeck(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                        placeholder="0.0" type="number" 
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-surface-container p-4 md:p-6 rounded-xl border border-outline-variant space-y-4 md:space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h3 className="text-sm font-black text-on-surface uppercase tracking-widest">Dobras Cutâneas (mm)</h3>
                    <span className="bg-[#4edea31a] text-primary px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-[#4edea333] self-start sm:self-auto">Adipômetro Ativo</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                    {[
                      { label: 'Tricipital', key: 'tricipital' },
                      { label: 'Subescapular', key: 'subescapular' },
                      { label: 'Subaxilar', key: 'subaxilar' },
                      { label: 'Peitoral', key: 'peitoral' },
                      { label: 'Abdômen', key: 'abdomen' },
                      { label: 'Suprailíaca', key: 'suprailiaca' },
                      { label: 'Coxa', key: 'coxa' }
                    ].map((fold) => (
                      <div key={fold.key} className="space-y-2">
                        <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider px-1">{fold.label}</label>
                        <input 
                          value={folds[fold.key as keyof Skinfolds] || ''}
                          onChange={(e) => handleFoldChange(fold.key as keyof Skinfolds, e.target.value)}
                          className="w-full bg-surface-container-high border border-outline-variant rounded-lg p-3 text-on-surface outline-none focus:border-primary transition-all" 
                          placeholder="0.0" 
                          type="number" 
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="md:col-span-4 space-y-8">
                <div className="sticky top-24 space-y-8">
                  <div className="bg-surface-container p-8 rounded-3xl border border-outline-variant relative overflow-hidden group shadow-2xl">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-125 transition-transform group-hover:opacity-20">
                      <Scale size={120} />
                    </div>
                    
                    <div className="space-y-8 relative z-10">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em]">Resultado IMC</span>
                        </div>
                        <span className="text-3xl font-black text-primary group-hover:scale-110 transition-transform">{bmiValue}</span>
                      </div>

                      <div className="bg-surface-dim p-6 rounded-2xl border border-outline-variant space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em]">Estimativa de BF</span>
                          <Activity size={16} className="text-primary" />
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black text-on-surface">{bodyFatValue}</span>
                          <span className="text-sm font-bold text-on-surface-variant">%</span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em]">Gasto Calórico (TDEE)</span>
                        </div>
                        <div className="text-right">
                          <span className="text-3xl font-black text-primary block">{tdeeValue}</span>
                          <span className="text-[10px] uppercase font-bold text-on-surface-variant tracking-widest">kcal/dia</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-surface-container border border-outline-variant p-6 rounded-3xl relative overflow-hidden group">
                    <img 
                      src={MOTIVATION_IMAGE} 
                      className="absolute inset-0 w-full h-full object-cover opacity-20 filter grayscale group-hover:scale-110 transition-transform duration-700" 
                      alt="" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-[#171f33cc] to-transparent" />
                    <div className="relative z-10 space-y-4">
                      <div className="p-2 bg-[#4edea333] w-fit rounded-lg">
                        <Info size={16} className="text-primary" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-on-surface uppercase tracking-widest">Nota do Atendimento</h4>
                        <textarea 
                          value={attendanceNote}
                          onChange={(e) => setAttendanceNote(e.target.value)}
                          className="w-full bg-transparent border-none p-0 text-sm text-on-surface-variant h-32 resize-none focus:ring-0 mt-2 font-medium" 
                          placeholder="Digite aqui as observações desta sessão..." 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Evolution Grid - History and Chart */}
            <div data-html2canvas-ignore="true" className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12 pb-20">
              {/* History Table Column */}
              <div className="bg-surface-container rounded-3xl border border-outline-variant overflow-hidden shadow-xl flex flex-col">
                <div className="p-6 md:p-8 border-b border-outline-variant flex justify-between items-center bg-surface-container-high/20">
                  <div>
                    <h3 className="text-xl font-black text-on-surface tracking-tight uppercase">Histórico Recente</h3>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mt-1">Sessões Anteriores</p>
                  </div>
                  <button onClick={fetchEvaluations} className="text-primary hover:rotate-180 transition-transform duration-500 bg-surface-dim p-2 rounded-full border border-outline-variant">
                    <RefreshCw size={18} />
                  </button>
                </div>
                <div className="flex-1 overflow-x-auto overflow-y-auto max-h-[400px] scrollbar-thin scrollbar-thumb-outline-variant">
                   <table className="w-full text-left">
                    <thead className="bg-surface-dim/80 backdrop-blur-sm sticky top-0 z-10 text-[10px] font-black uppercase tracking-widest text-on-surface-variant border-b border-outline-variant">
                      <tr>
                        <th className="px-8 py-4">Paciente</th>
                        <th className="px-8 py-4 text-center">Data</th>
                        <th className="px-8 py-4 text-center">Peso</th>
                        <th className="px-8 py-4 text-center">% BF</th>
                        <th className="px-8 py-4 text-center">IMC</th>
                        <th className="px-8 py-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {fetchLoading ? (
                        <tr>
                          <td colSpan={6} className="px-8 py-20 text-center">
                            <Loader2 className="animate-spin text-primary inline mr-2" size={20} />
                            <span className="text-xs font-black uppercase tracking-widest text-on-surface-variant">Carregando histórico...</span>
                          </td>
                        </tr>
                      ) : !patientName ? (
                        <tr>
                          <td colSpan={6} className="px-8 py-20 text-center text-xs font-bold text-on-surface-variant uppercase tracking-widest">
                            Selecione um paciente para ver o histórico.
                          </td>
                        </tr>
                      ) : tableEvaluations.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-8 py-20 text-center text-xs font-bold text-on-surface-variant uppercase tracking-widest">
                            Nenhuma avaliação encontrada.
                          </td>
                        </tr>
                      ) : (
                        tableEvaluations.map((ev, index) => {
                          const previousEvaluation = tableEvaluations[index + 1];
                          const samePatient = !!previousEvaluation;
                          const isSelected = selectedComparisons.find(e => e.id === ev.id);
                          
                          // Weight diff
                          const weightDiff = (samePatient && typeof ev.weight === 'number' && typeof previousEvaluation.weight === 'number') ? (ev.weight - previousEvaluation.weight) : null;
                          
                          // Lean Mass calc: Peso - ((Peso * BF) / 100)
                          const getLeanMass = (weight: number, bf: number | undefined | null) => {
                            if (bf === undefined || bf === null) return null;
                            return weight - ((weight * Number(bf)) / 100);
                          };
                          
                          const evLeanMass = getLeanMass(Number(ev.weight), ev.bodyFat ? Number(ev.bodyFat) : null);
                          const prevLeanMass = samePatient ? getLeanMass(Number(previousEvaluation.weight), previousEvaluation.bodyFat ? Number(previousEvaluation.bodyFat) : null) : null;
                          const leanMassDiff = (evLeanMass !== null && prevLeanMass !== null) ? (evLeanMass - prevLeanMass) : null;
                          
                          return (
                            <tr 
                              key={ev.id} 
                              onClick={() => handleSelect(ev)}
                              className={`hover:bg-primary/5 transition-all group cursor-pointer border-l-4 border-transparent ${isSelected ? 'bg-primary/10 border-primary ring-2 ring-primary ring-inset' : ''}`}
                            >
                              <td className="px-8 py-5 text-sm font-black text-on-surface">{ev.patientName}</td>
                              <td className="px-8 py-5 text-center text-[10px] font-black text-on-surface-variant uppercase tracking-widest">
                                {ev.createdAt?.toDate?.() ? ev.createdAt.toDate().toLocaleDateString('pt-BR') : 'Nov/24'}
                              </td>
                              <td className="px-8 py-5 text-center">
                                <span className="bg-surface-dim px-3 py-1 rounded-full text-sm font-black text-primary border border-outline-variant">{ev.weight}kg</span>
                                {weightDiff !== null && weightDiff !== 0 && (
                                  <div className={`text-[10px] font-bold mt-1 ${weightDiff > 0 ? 'text-[#4edea3]' : 'text-error'}`}>
                                    {weightDiff > 0 ? '+' : ''}{weightDiff.toFixed(1)}kg
                                  </div>
                                )}
                              </td>
                              <td className="px-8 py-5 text-center">
                                <span className="text-sm font-black text-on-surface">
                                  {ev.bodyFat !== undefined && ev.bodyFat !== null ? `${Number(ev.bodyFat).toFixed(1)}%` : '--'}
                                </span>
                                {leanMassDiff !== null && leanMassDiff !== 0 && (
                                  <div className={`text-[10px] font-bold mt-1 ${leanMassDiff > 0 ? 'text-[#4edea3]' : 'text-error'}`}>
                                    {leanMassDiff > 0 ? '+' : ''}{leanMassDiff.toFixed(1)}kg
                                  </div>
                                )}
                              </td>
                              <td className="px-8 py-5 text-center">
                                <span className="text-sm font-bold text-primary">
                                  {ev.bmi !== undefined && ev.bmi !== null ? Number(ev.bmi).toFixed(1) : '--.-'}
                                </span>
                              </td>
                              <td className="px-8 py-5 text-right flex items-center justify-end gap-2">
                                {deletingEvalId === ev.id ? (
                                  <div className="flex items-center gap-1 bg-error/10 p-1 rounded-lg border border-error/20" onClick={(e) => e.stopPropagation()}>
                                    <span className="text-[9px] font-black text-error uppercase tracking-wider px-1">Excluir?</span>
                                    <button
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        await handleDelete(ev.id);
                                        setDeletingEvalId(null);
                                      }}
                                      className="px-2 py-0.5 bg-error text-white text-[9px] font-black rounded hover:brightness-110 transition-all uppercase"
                                    >
                                      Sim
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeletingEvalId(null);
                                      }}
                                      className="px-2 py-0.5 bg-surface-container-high border border-outline-variant text-[9px] font-black text-on-surface-variant rounded hover:bg-surface-container transition-all uppercase"
                                    >
                                      Não
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(ev);
                                      }}
                                      className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-lg transition-all"
                                    >
                                      <Edit size={16} />
                                    </button>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeletingEvalId(ev.id || null);
                                      }}
                                      className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg transition-all"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                   </table>
                </div>
              </div>

              {/* Chart Column */}
              <div className="bg-surface-container rounded-3xl border border-outline-variant p-6 md:p-8 flex flex-col shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-10 opacity-5 -mr-10 -mt-10 group-hover:scale-125 transition-transform duration-700">
                  <TrendingUp size={240} />
                </div>
                
                <div className="relative z-10 flex justify-between items-start mb-8">
                  <div>
                    <h3 className="text-xl font-black text-on-surface uppercase tracking-tight">Evolução do Paciente</h3>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mt-1">Progresso Antropométrico</p>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                       <div className="w-2.5 h-2.5 rounded-full bg-[#10b981] shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                       <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Peso</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <div className="w-1.5 h-3.5 rounded-full bg-[#3b82f6] shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                       <div className="flex flex-col leading-[0.95] -space-y-[1px]">
                         <span className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest">%</span>
                         <span className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest">BF</span>
                       </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 w-full min-h-[300px]">
                  {!patientName ? (
                    <div className="h-full flex flex-col items-center justify-center p-8 space-y-4 border-2 border-dashed border-outline-variant rounded-2xl bg-surface-dim/30 min-h-[300px]">
                      <TrendingUp size={40} className="text-on-surface-variant opacity-20" />
                      <p className="text-xs font-bold text-on-surface-variant uppercase tracking-[0.15em] text-center max-w-[280px]">
                        Selecione um paciente para ver os dados de evolução.
                      </p>
                    </div>
                  ) : chartData.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center p-8 space-y-4 border-2 border-dashed border-outline-variant rounded-2xl bg-surface-dim/30 min-h-[300px]">
                      <TrendingUp size={40} className="text-on-surface-variant opacity-20" />
                      <p className="text-xs font-semibold text-on-surface-variant text-center max-w-[280px]">
                        Gere a primeira avaliação para iniciar o gráfico de progresso.
                      </p>
                    </div>
                  ) : (
                    <div className="w-full h-[300px] mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                          <defs>
                            <linearGradient id="colorPeso" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorBF" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2D3748" opacity={0.3} />
                          <XAxis dataKey="data" stroke="#718096" style={{ fontSize: '12px' }} tickLine={false} />
                          <YAxis 
                            yAxisId="left" 
                            stroke="#10B981" 
                            domain={['dataMin - 3', 'dataMax + 3']} 
                            tickLine={false} 
                            style={{ fontSize: '12px' }} 
                          />
                          <YAxis 
                            yAxisId="right" 
                            orientation="right" 
                            stroke="#3B82F6" 
                            domain={[5, 25]} 
                            tickLine={false} 
                            style={{ fontSize: '12px' }} 
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1A202C', borderColor: '#2D3748', color: '#FFF', borderRadius: '8px' }} 
                            formatter={(value: any, name: string) => {
                              if (name === 'PESO') return [`${value} kg`, name];
                              if (name === '% BF') return [`${value}%`, name];
                              return [value, name];
                            }}
                          />
                          <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px', fontSize: '12px' }} />
                          <Area 
                            yAxisId="left" 
                            type="monotone" 
                            dataKey="peso" 
                            stroke="#10B981" 
                            strokeWidth={3} 
                            fillOpacity={1} 
                            fill="url(#colorPeso)" 
                            name="PESO" 
                            dot={false} 
                            activeDot={{ r: 6 }} 
                          />
                          <Area 
                            yAxisId="right" 
                            type="monotone" 
                            dataKey="bf" 
                            stroke="#3B82F6" 
                            strokeWidth={3} 
                            fillOpacity={1} 
                            fill="url(#colorBF)" 
                            name="% BF" 
                            dot={false} 
                            activeDot={{ r: 6 }} 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
      </motion.div>

      {/* Print-Only Layout */}
      {patientName && (
        <div className="hidden print:block text-[#0f172a] bg-white font-sans max-w-4xl mx-auto p-6 space-y-6 tabular-nums">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-[#059669] pb-5">
            <div>
              <h1 className="text-3xl font-extrabold text-[#065f46] tracking-tight">CRN Nutrição</h1>
              <p className="text-sm text-[#64748b] font-medium">Dr. Antônio Feitoza - Nutricionista</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-[#1e293b]">Ficha de Avaliação Antropométrica</h2>
              <p className="text-xs text-[#94a3b8] mt-1">
                {selectedDate ? new Date(selectedDate + "T12:00:00").toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>

          {/* Patient Details Info */}
          <div className="grid grid-cols-3 gap-5 bg-[#f8fafc] p-5 rounded-2xl border border-[#e2e8f0] [page-break-inside:avoid]">
            <div>
              <p className="text-[#94a3b8] text-[10px] font-black uppercase tracking-wider">Paciente</p>
              <p className="text-[#1e293b] font-extrabold text-lg">{patientName}</p>
            </div>
            <div>
              <p className="text-[#94a3b8] text-[10px] font-black uppercase tracking-wider">Gênero</p>
              <p className="text-[#1e293b] font-extrabold text-lg">
                {gender === 'male' ? 'Masculino' : 'Feminino'}
              </p>
            </div>
            <div>
              <p className="text-[#94a3b8] text-[10px] font-black uppercase tracking-wider">Idade</p>
              <p className="text-[#1e293b] font-extrabold text-lg">
                {age ? `${age} anos` : '-'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-[#94a3b8] text-[10px] font-black uppercase tracking-wider">Objetivo</p>
              <p className="text-[#1e293b] font-bold text-base">
                {objective || '-'}
              </p>
            </div>
            <div>
              <p className="text-[#94a3b8] text-[10px] font-black uppercase tracking-wider">Data do Atendimento</p>
              <p className="text-[#1e293b] font-bold text-base">
                {selectedDate ? new Date(selectedDate + "T12:00:00").toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>

          {/* Anthropometric Results */}
          <div className="border border-[#e2e8f0] rounded-2xl p-5 bg-[#f8fafc] space-y-4 [page-break-inside:avoid]">
            <h3 className="text-xs font-black text-[#64748b] uppercase tracking-widest border-b border-dashed border-[#e2e8f0] pb-2">
              Dados Antropométricos e Gasto Energético
            </h3>
            <div className="grid grid-cols-5 gap-3 text-center">
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Peso Atual</p>
                <p className="text-base font-black text-[#1e293b] mt-1">{weight ? `${weight} kg` : '-'}</p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Altura</p>
                <p className="text-base font-black text-[#1e293b] mt-1">{height ? `${height} cm` : '-'}</p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">IMC</p>
                <p className="text-base font-black text-[#047857] mt-1">{bmiValue} <span className="text-xs font-medium text-[#94a3b8]">kg/m²</span></p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Gordura Corporal (BF)</p>
                <p className="text-base font-black text-[#065f46] mt-1">
                  {bodyFatValue !== '--.-' ? `${bodyFatValue}%` : '-'}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Gasto Diário (TDEE)</p>
                <p className="text-sm font-black text-[#1e293b] mt-1">{tdeeValue} <span className="text-[9px] text-[#94a3b8]">kcal</span></p>
              </div>
            </div>
          </div>

          {/* Detailed Body Composition Results */}
          <div className="border border-[#e2e8f0] rounded-2xl p-5 bg-[#f8fafc] space-y-4 [page-break-inside:avoid]">
            <h3 className="text-xs font-black text-[#64748b] uppercase tracking-widest border-b border-dashed border-[#e2e8f0] pb-2">
              Resultados da Composição Corporal
            </h3>
            <div className="grid grid-cols-5 gap-3 text-center">
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Densidade Corporal</p>
                <p className="text-base font-black text-[#1e293b] mt-1">
                  {bodyComposition.density !== '--.----' ? `${bodyComposition.density} g/cm³` : '-'}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Percentual de Gordura (%BF)</p>
                <p className="text-base font-black text-[#e11d48] mt-1">
                  {bodyComposition.bf !== '--.-' ? `${bodyComposition.bf}%` : '-'}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Gordura Absoluta</p>
                <p className="text-base font-black text-[#b45309] mt-1">
                  {bodyComposition.fatKg !== '--.-' ? `${bodyComposition.fatKg} kg` : '-'}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Massa Magra Absoluta</p>
                <p className="text-base font-black text-[#047857] mt-1">
                  {bodyComposition.leanKg !== '--.-' ? `${bodyComposition.leanKg} kg` : '-'}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Percentual Massa Magra</p>
                <p className="text-base font-black text-[#065f46] mt-1">
                  {bodyComposition.leanPct !== '--.-' ? `${bodyComposition.leanPct}%` : '-'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* Perímetros Table */}
            <div className="border border-[#e2e8f0] rounded-2xl p-5 bg-white space-y-4 [page-break-inside:avoid]">
              <h3 className="text-xs font-black text-[#64748b] uppercase tracking-widest border-b border-[#e2e8f0] pb-2">
                Perímetros e Medidas
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#f1f5f9] text-[10px] font-black uppercase text-[#94a3b8]">
                    <th className="text-left pb-2">Região Corporal</th>
                    <th className="text-right pb-2">Circunferência (cm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9] text-[#334155]">
                  <tr>
                    <td className="py-2.5 font-bold">Cintura</td>
                    <td className="py-2.5 text-right font-black text-[#0f172a]">{waist ? `${waist} cm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold">Abdominal</td>
                    <td className="py-2.5 text-right font-black text-[#0f172a]">{abdominal ? `${abdominal} cm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold">Pescoço</td>
                    <td className="py-2.5 text-right font-black text-[#0f172a]">{neck ? `${neck} cm` : '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Dobras Cutâneas Table */}
            <div className="border border-[#e2e8f0] rounded-2xl p-5 bg-white space-y-4 [page-break-inside:avoid]">
              <h3 className="text-xs font-black text-[#64748b] uppercase tracking-widest border-b border-[#e2e8f0] pb-2">
                Dobras Cutâneas
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#f1f5f9] text-[10px] font-black uppercase text-[#94a3b8]">
                    <th className="text-left pb-2">Dobra Cutânea</th>
                    <th className="text-right pb-2">Espessura (mm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9] text-[#334155] font-medium">
                  <tr>
                    <td className="py-1.5 font-semibold">Tricipital</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.tricipital ? `${folds.tricipital} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Subescapular</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.subescapular ? `${folds.subescapular} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Subaxilar</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.subaxilar ? `${folds.subaxilar} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Peitoral</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.peitoral ? `${folds.peitoral} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Abdômen</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.abdomen ? `${folds.abdomen} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Suprailíaca</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.suprailiaca ? `${folds.suprailiaca} mm` : '-'}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-semibold">Coxa</td>
                    <td className="py-1.5 text-right font-bold text-[#0f172a]">{folds.coxa ? `${folds.coxa} mm` : '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* General Notes and Guidelines */}
          {attendanceNote && (
            <div className="border border-[#e2e8f0] rounded-2xl p-5 bg-[#f8fafc] space-y-2 [page-break-inside:avoid]">
              <h3 className="text-xs font-black text-[#64748b] uppercase tracking-widest border-b border-[#e2e8f0] pb-2">
                Anotações e Observações do Atendimento
              </h3>
              <p className="text-[#334155] text-sm whitespace-pre-wrap font-medium leading-relaxed">{attendanceNote}</p>
            </div>
          )}

          {/* Signatures */}
          <PrintSignatureFooter description="Documento antropométrico gerado digitalmente pelo sistema CRN Nutrição." />
        </div>
      )}
    </DashboardLayout>
  );
}
