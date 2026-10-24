'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Plus, 
  Calendar, 
  TrendingUp, 
  Dumbbell, 
  Camera, 
  Save, 
  Trash2, 
  Maximize2, 
  ChevronRight, 
  ArrowLeftRight, 
  Info,
  Scale,
  Sparkles,
  ArrowRight,
  User,
  Heart,
  Undo
} from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { Patient, PatientService } from '@/lib/patient-service';
import { EvolutionService, EvolutionRecord } from '@/lib/evolution-service';
import { useAuth } from '@/components/supabase-provider';

// Standard SVG anatomy coordinates for anterior and posterior muscle mapping
// We use simple beautifully designed modern geometric forms or paths that scale dynamically
export default function EvolutionPage() {
  const { user } = useAuth();
  
  // State
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [records, setRecords] = useState<EvolutionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Active comparison state
  const [recordBeforeId, setRecordBeforeId] = useState<string>('');
  const [recordAfterId, setRecordAfterId] = useState<string>('');
  
  // UI Tabs / Modes
  const [viewMode, setViewMode] = useState<'anterior' | 'posterior'>('anterior');
  const [genderModel, setGenderModel] = useState<'male' | 'female'>('male');
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState<string>('Peito');
  
  // Form state for new evolution record
  const [newDate, setNewDate] = useState<string>(new Date().toLocaleDateString('en-CA'));
  const [newWeight, setNewWeight] = useState<number | ''>('');
  const [newBicepsL, setNewBicepsL] = useState<number | ''>('');
  const [newBicepsR, setNewBicepsR] = useState<number | ''>('');
  const [newChest, setNewChest] = useState<number | ''>('');
  const [newThighL, setNewThighL] = useState<number | ''>('');
  const [newThighR, setNewThighR] = useState<number | ''>('');
  const [newWaist, setNewWaist] = useState<number | ''>('');
  const [newShoulders, setNewShoulders] = useState<number | ''>('');
  const [newCalfL, setNewCalfL] = useState<number | ''>('');
  const [newCalfR, setNewCalfR] = useState<number | ''>('');
  const [newNotes, setNewNotes] = useState<string>('');
  const [newPhotoBefore, setNewPhotoBefore] = useState<string>('');
  const [newPhotoAfter, setNewPhotoAfter] = useState<string>('');

  const [saving, setSaving] = useState(false);

  // Load patients and initial data
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const patientsList = await PatientService.getAll();
        setPatients(patientsList || []);
        if (patientsList && patientsList.length > 0) {
          // Select first active patient if any
          const firstPatient = patientsList[0];
          setSelectedPatientId(firstPatient.id || '');
        }
      } catch (err) {
        console.error('Failed to load patients for evolution:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Load records when selected patient changes
  useEffect(() => {
    if (!selectedPatientId) {
      setRecords([]);
      return;
    }
    async function loadRecords() {
      try {
        const history = await EvolutionService.getByPatientId(selectedPatientId);
        setRecords(history);
        if (history.length >= 2) {
          // Set before to oldest, after to newest
          setRecordBeforeId(history[0].id || '');
          setRecordAfterId(history[history.length - 1].id || '');
        } else if (history.length === 1) {
          setRecordBeforeId(history[0].id || '');
          setRecordAfterId(history[0].id || '');
        } else {
          setRecordBeforeId('');
          setRecordAfterId('');
        }
      } catch (err) {
        console.error('Failed to load evolution history:', err);
      }
    }
    loadRecords();
  }, [selectedPatientId]);

  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const recordBefore = records.find(r => r.id === recordBeforeId);
  const recordAfter = records.find(r => r.id === recordAfterId);

  // Muscle definitions for interactive atlas
  const muscles = [
    {
      name: 'Peito',
      key: 'chest',
      view: 'anterior',
      femaleDesc: 'Grande peitoral e feixes musculares anteriores.',
      maleDesc: 'Pectoralis major: Músculo robusto em leque que move e rotaciona o braço.',
      getBeforeVal: () => recordBefore?.chest || 0,
      getAfterVal: () => recordAfter?.chest || 0,
      min: 70,
      max: 130
    },
    {
      name: 'Bíceps Esquerdo',
      key: 'bicepsL',
      view: 'anterior',
      femaleDesc: 'Bíceps braquial e braquiorradial do membro esquerdo.',
      maleDesc: 'Biceps brachii: Flexor potente do cotovelo e supinador do antebraço esquerdo.',
      getBeforeVal: () => recordBefore?.bicepsL || 0,
      getAfterVal: () => recordAfter?.bicepsL || 0,
      min: 15,
      max: 55
    },
    {
      name: 'Bíceps Direito',
      key: 'bicepsR',
      view: 'anterior',
      femaleDesc: 'Bíceps braquial e braquiorradial do membro direito.',
      maleDesc: 'Biceps brachii: Flexor potente do cotovelo e supinador do antebraço direito.',
      getBeforeVal: () => recordBefore?.bicepsR || 0,
      getAfterVal: () => recordAfter?.bicepsR || 0,
      min: 15,
      max: 55
    },
    {
      name: 'Abdomen',
      key: 'waist',
      view: 'anterior',
      femaleDesc: 'Músculos reto abdominal, oblíquos e transverso.',
      maleDesc: 'Rectus abdominis & Oblíquos: Estabilizador do core e flexor da coluna vertebral.',
      getBeforeVal: () => recordBefore?.waist || 0,
      getAfterVal: () => recordAfter?.waist || 0,
      min: 50,
      max: 120
    },
    {
      name: 'Ombros',
      key: 'shoulders',
      view: 'anterior',
      femaleDesc: 'Deltoides anteriores e laterais da cintura escapular.',
      maleDesc: 'Deltoid: Músculo triangular que recobre os ombros, responsável por abdução e rotação.',
      getBeforeVal: () => recordBefore?.shoulders || 0,
      getAfterVal: () => recordAfter?.shoulders || 0,
      min: 80,
      max: 150
    },
    {
      name: 'Coxa Esquerda',
      key: 'thighL',
      view: 'anterior',
      femaleDesc: 'Quadríceps femoral (reto femoral, vasto lateral e medial) esquerdo.',
      maleDesc: 'Quadriceps femoris: Extensor vigoroso do joelho e flexor do quadril esquerdo.',
      getBeforeVal: () => recordBefore?.thighL || 0,
      getAfterVal: () => recordAfter?.thighL || 0,
      min: 35,
      max: 85
    },
    {
      name: 'Coxa Direita',
      key: 'thighR',
      view: 'anterior',
      femaleDesc: 'Quadríceps femoral (reto femoral, vasto lateral e medial) direito.',
      maleDesc: 'Quadriceps femoris: Extensor vigoroso do joelho e flexor do quadril direito.',
      getBeforeVal: () => recordBefore?.thighR || 0,
      getAfterVal: () => recordAfter?.thighR || 0,
      min: 35,
      max: 85
    },
    // Posterior muscles
    {
      name: 'Costas / Dorsais',
      key: 'shoulders_post',
      view: 'posterior',
      femaleDesc: 'Trapézio superior/médio e latíssimo do dorso.',
      maleDesc: 'Latissimus dorsi & Trapezius: Músculos dorsais amplos que dão o formato em V ao tronco.',
      getBeforeVal: () => recordBefore?.shoulders || 0,
      getAfterVal: () => recordAfter?.shoulders || 0,
      min: 80,
      max: 150
    },
    {
      name: 'Tríceps Esquerdo',
      key: 'bicepsL_post',
      view: 'posterior',
      femaleDesc: 'Tríceps braquial (cabeça longa e lateral) do lado esquerdo.',
      maleDesc: 'Triceps brachii: Músculo extensor da articulação do cotovelo esquerdo.',
      getBeforeVal: () => recordBefore?.bicepsL || 0,
      getAfterVal: () => recordAfter?.bicepsL || 0,
      min: 15,
      max: 55
    },
    {
      name: 'Tríceps Direito',
      key: 'bicepsR_post',
      view: 'posterior',
      femaleDesc: 'Tríceps braquial (cabeça longa e lateral) do lado direito.',
      maleDesc: 'Triceps brachii: Músculo extensor da articulação do cotovelo direito.',
      getBeforeVal: () => recordBefore?.bicepsR || 0,
      getAfterVal: () => recordAfter?.bicepsR || 0,
      min: 15,
      max: 55
    },
    {
      name: 'Panturrilha Esquerda',
      key: 'calfL',
      view: 'posterior',
      femaleDesc: 'Músculo gastrocnêmio e sóleo da perna esquerda.',
      maleDesc: 'Gastrocnemius & Soleus: Músculo extensor plantar do tornozelo esquerdo.',
      getBeforeVal: () => recordBefore?.calfL || 0,
      getAfterVal: () => recordAfter?.calfL || 0,
      min: 20,
      max: 55
    },
    {
      name: 'Panturrilha Direita',
      key: 'calfR',
      view: 'posterior',
      femaleDesc: 'Músculo gastrocnêmio e sóleo da perna direita.',
      maleDesc: 'Gastrocnemius & Soleus: Músculo extensor plantar do tornozelo direito.',
      getBeforeVal: () => recordBefore?.calfR || 0,
      getAfterVal: () => recordAfter?.calfR || 0,
      min: 20,
      max: 55
    }
  ];

  const currentMuscle = muscles.find(m => m.name === selectedMuscle) || muscles[0];

  // Helper to handle image files
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'before') {
          setNewPhotoBefore(reader.result as string);
        } else {
          setNewPhotoAfter(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Create evolution record handler
  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !newWeight || !newBicepsL || !newBicepsR || !newChest || !newThighL || !newThighR || !newWaist || !newShoulders || !newCalfL || !newCalfR) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    setSaving(true);
    try {
      const newRec = await EvolutionService.create({
        patientId: selectedPatientId,
        patientName: selectedPatient?.name || 'Paciente',
        date: newDate,
        weight: Number(newWeight),
        bicepsL: Number(newBicepsL),
        bicepsR: Number(newBicepsR),
        chest: Number(newChest),
        thighL: Number(newThighL),
        thighR: Number(newThighR),
        waist: Number(newWaist),
        shoulders: Number(newShoulders),
        calfL: Number(newCalfL),
        calfR: Number(newCalfR),
        notes: newNotes,
        photoBefore: newPhotoBefore || undefined,
        photoAfter: newPhotoAfter || undefined
      });

      // Refresh list
      const history = await EvolutionService.getByPatientId(selectedPatientId);
      setRecords(history);
      
      // Select newly created as newest
      setRecordAfterId(newRec.id || '');
      if (history.length >= 2) {
        setRecordBeforeId(history[0].id || '');
      } else {
        setRecordBeforeId(newRec.id || '');
      }

      // Reset form
      setShowAddForm(false);
      setNewWeight('');
      setNewBicepsL('');
      setNewBicepsR('');
      setNewChest('');
      setNewThighL('');
      setNewThighR('');
      setNewWaist('');
      setNewShoulders('');
      setNewCalfL('');
      setNewCalfR('');
      setNewNotes('');
      setNewPhotoBefore('');
      setNewPhotoAfter('');

    } catch (err) {
      console.error('Error saving evolution record:', err);
      alert('Falha ao salvar registro de evolução.');
    } finally {
      setSaving(false);
    }
  };

  // Delete evaluation record
  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm('Tem certeza de que deseja excluir este registro de evolução muscular?')) return;
    try {
      await EvolutionService.delete(id);
      const history = await EvolutionService.getByPatientId(selectedPatientId);
      setRecords(history);
      if (history.length >= 2) {
        setRecordBeforeId(history[0].id || '');
        setRecordAfterId(history[history.length - 1].id || '');
      } else if (history.length === 1) {
        setRecordBeforeId(history[0].id || '');
        setRecordAfterId(history[0].id || '');
      } else {
        setRecordBeforeId('');
        setRecordAfterId('');
      }
    } catch (err) {
      console.error('Error deleting record:', err);
    }
  };

  // Helper to calculate muscle scaling metrics dynamically!
  // It computes the growth ratio of a muscle from Before to After to apply custom visual styling
  const getMuscleStatus = (muscleKey: string) => {
    if (!recordBefore || !recordAfter) return { ratio: 1, percentChange: 0, isGain: false };
    
    let beforeVal = 0;
    let afterVal = 0;
    
    if (muscleKey === 'chest') {
      beforeVal = recordBefore.chest;
      afterVal = recordAfter.chest;
    } else if (muscleKey === 'bicepsL') {
      beforeVal = recordBefore.bicepsL;
      afterVal = recordAfter.bicepsL;
    } else if (muscleKey === 'bicepsR') {
      beforeVal = recordBefore.bicepsR;
      afterVal = recordAfter.bicepsR;
    } else if (muscleKey === 'waist') {
      beforeVal = recordBefore.waist;
      afterVal = recordAfter.waist;
    } else if (muscleKey === 'shoulders') {
      beforeVal = recordBefore.shoulders;
      afterVal = recordAfter.shoulders;
    } else if (muscleKey === 'thighL') {
      beforeVal = recordBefore.thighL;
      afterVal = recordAfter.thighL;
    } else if (muscleKey === 'thighR') {
      beforeVal = recordBefore.thighR;
      afterVal = recordAfter.thighR;
    } else if (muscleKey === 'calfL') {
      beforeVal = recordBefore.calfL;
      afterVal = recordAfter.calfL;
    } else if (muscleKey === 'calfR') {
      beforeVal = recordBefore.calfR;
      afterVal = recordAfter.calfR;
    }

    if (beforeVal === 0) return { ratio: 1, percentChange: 0, isGain: false };
    
    const percentChange = ((afterVal - beforeVal) / beforeVal) * 100;
    // Cap scale ratio to prevent visual distortion
    const ratio = Math.min(1.4, Math.max(0.7, 1 + (percentChange / 100)));
    return {
      ratio,
      percentChange: Number(percentChange.toFixed(1)),
      isGain: afterVal > beforeVal
    };
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header section mimicking premium clinical dashboard */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-primary font-bold text-sm mb-1">
              <TrendingUp size={16} />
              <span>Anatomia Humana & Evolução 3D</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Evolução Corporal
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Analise, compare e demonstre visualmente a hipertrofia e evolução muscular do paciente de forma interativa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Patient selector */}
            <div className="relative">
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-sm min-w-[200px]"
              >
                <option value="" disabled>Selecionar Paciente...</option>
                {patients.map((pat) => (
                  <option key={pat.id} value={pat.id}>
                    {pat.name}
                  </option>
                ))}
              </select>
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            </div>

            {selectedPatientId && (
              <button
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-2xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Plus size={16} />
                <span>Nova Medição</span>
              </button>
            )}
          </div>
        </div>

        {!selectedPatientId ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800">
            <Users className="text-slate-300 dark:text-slate-700 mb-4" size={48} />
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Escolha um Paciente</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-4">
              Selecione um paciente na barra superior para carregar seus dados antropométricos e visualizar sua evolução corporal 3D.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            
            {/* LEFT / CENTRAL COLUMN: Dynamic Muscular Interactive Atlas (Takes 7 Cols on desktop) */}
            <div className="xl:col-span-7 flex flex-col gap-6">
              
              {/* The Anatomical Canvas Card */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-slate-100 shadow-2xl relative overflow-hidden flex flex-col min-h-[600px] justify-between">
                
                {/* Visual grid / cybernetic layout decoration */}
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-20 pointer-events-none" />
                
                <div className="z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
                      <Sparkles className="text-primary" size={16} />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm tracking-wide text-slate-200 uppercase">Mapeamento de Massa</h3>
                      <span className="text-[11px] text-slate-500 font-mono">MODEL: 3D-HOLOGRAM-LAYERED</span>
                    </div>
                  </div>

                  {/* Anatomical controls */}
                  <div className="flex items-center gap-2">
                    {/* View mode selector */}
                    <div className="flex p-0.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold font-mono">
                      <button
                        onClick={() => setViewMode('anterior')}
                        className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'anterior' ? 'bg-primary text-on-primary' : 'text-slate-400 hover:text-slate-100'}`}
                      >
                        ANTERIOR
                      </button>
                      <button
                        onClick={() => setViewMode('posterior')}
                        className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'posterior' ? 'bg-primary text-on-primary' : 'text-slate-400 hover:text-slate-100'}`}
                      >
                        POSTERIOR
                      </button>
                    </div>

                    {/* Gender model toggle */}
                    <div className="flex p-0.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold font-mono">
                      <button
                        onClick={() => setGenderModel('male')}
                        className={`px-3 py-1.5 rounded-lg transition-all ${genderModel === 'male' ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
                        title="Modelo Masculino"
                      >
                        M
                      </button>
                      <button
                        onClick={() => setGenderModel('female')}
                        className={`px-3 py-1.5 rounded-lg transition-all ${genderModel === 'female' ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
                        title="Modelo Feminino"
                      >
                        F
                      </button>
                    </div>
                  </div>
                </div>

                {/* Main Interactive Anatomy Display */}
                <div className="z-10 flex-1 flex flex-col md:flex-row items-center justify-center gap-8 py-8">
                  
                  {/* SVG Map of the human muscles */}
                  <div className="relative w-full max-w-[280px] h-[420px] bg-slate-900/80 rounded-2xl border border-slate-800/80 p-4 shadow-inner flex items-center justify-center group/atlas">
                    
                    {/* Hologram aesthetic lines */}
                    <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent animate-pulse" />
                    <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

                    <svg
                      viewBox="0 0 200 400"
                      className="w-full h-full transition-transform duration-500 group-hover/atlas:scale-[1.02]"
                    >
                      {/* Body Silhouette Outline Background */}
                      <path
                        d="M100,30 C108,30 115,35 115,48 C115,58 110,65 106,68 C115,70 125,75 128,88 C131,102 135,140 142,165 C146,180 148,198 142,205 C138,210 134,198 132,185 C129,170 126,145 126,130 C126,140 124,195 121,225 C118,255 122,300 125,335 C128,360 123,380 115,380 C110,380 106,370 104,350 C102,340 101,310 100,280 C99,310 98,340 96,350 C94,370 90,380 85,380 C77,380 72,360 75,335 C78,300 82,255 79,225 C76,195 74,140 74,130 C74,145 71,170 68,185 C66,198 62,210 58,205 C52,198 54,180 58,165 C65,140 69,102 72,88 C75,75 85,70 94,68 C90,65 85,58 85,48 C85,35 92,30 100,30 Z"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="1.5"
                        className="opacity-60"
                      />

                      {/* Head outline / cerebral core */}
                      <circle cx="100" cy="48" r="14" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                      <circle cx="100" cy="48" r="3" fill="#00e676" className="animate-ping" />

                      {/* Spine / Central Alignment Axis */}
                      <line x1="100" y1="62" x2="100" y2="280" stroke="#1e293b" strokeWidth="2" strokeDasharray="4 4" />

                      {/* CONDITIONAL MUSCLE GROUPS (Anterior View) */}
                      {viewMode === 'anterior' && (
                        <>
                          {/* Chest (Peito) */}
                          <g
                            onClick={() => setSelectedMuscle('Peito')}
                            className="cursor-pointer group"
                          >
                            {/* Left Pec */}
                            <path
                              d="M100,85 C110,85 120,88 124,105 C120,115 110,115 100,105 Z"
                              fill={selectedMuscle === 'Peito' ? '#00e676' : '#1e293b'}
                              fillOpacity={selectedMuscle === 'Peito' ? '0.4' : '0.15'}
                              stroke={selectedMuscle === 'Peito' ? '#00e676' : '#64748b'}
                              strokeWidth={selectedMuscle === 'Peito' ? '2.5' : '1.5'}
                              style={{
                                transformOrigin: '112px 95px',
                                transform: `scale(${getMuscleStatus('chest').ratio})`
                              }}
                              className="transition-all duration-500 hover:fill-primary/30"
                            />
                            {/* Right Pec */}
                            <path
                              d="M100,85 C90,85 80,88 76,105 C80,115 90,115 100,105 Z"
                              fill={selectedMuscle === 'Peito' ? '#00e676' : '#1e293b'}
                              fillOpacity={selectedMuscle === 'Peito' ? '0.4' : '0.15'}
                              stroke={selectedMuscle === 'Peito' ? '#00e676' : '#64748b'}
                              strokeWidth={selectedMuscle === 'Peito' ? '2.5' : '1.5'}
                              style={{
                                transformOrigin: '88px 95px',
                                transform: `scale(${getMuscleStatus('chest').ratio})`
                              }}
                              className="transition-all duration-500 hover:fill-primary/30"
                            />
                          </g>

                          {/* Ombros (Deltoids) */}
                          <g
                            onClick={() => setSelectedMuscle('Ombros')}
                            className="cursor-pointer"
                          >
                            {/* Left Deltoid */}
                            <path
                              d="M125,85 C132,88 135,100 132,108 C128,105 125,95 124,85 Z"
                              fill={selectedMuscle === 'Ombros' ? '#00e676' : '#1e293b'}
                              fillOpacity={selectedMuscle === 'Ombros' ? '0.4' : '0.15'}
                              stroke={selectedMuscle === 'Ombros' ? '#00e676' : '#64748b'}
                              strokeWidth={selectedMuscle === 'Ombros' ? '2.5' : '1.5'}
                              style={{
                                transformOrigin: '128px 95px',
                                transform: `scale(${getMuscleStatus('shoulders').ratio})`
                              }}
                              className="transition-all duration-500"
                            />
                            {/* Right Deltoid */}
                            <path
                              d="M75,85 C68,88 65,100 68,108 C72,105 75,95 76,85 Z"
                              fill={selectedMuscle === 'Ombros' ? '#00e676' : '#1e293b'}
                              fillOpacity={selectedMuscle === 'Ombros' ? '0.4' : '0.15'}
                              stroke={selectedMuscle === 'Ombros' ? '#00e676' : '#64748b'}
                              strokeWidth={selectedMuscle === 'Ombros' ? '2.5' : '1.5'}
                              style={{
                                transformOrigin: '72px 95px',
                                transform: `scale(${getMuscleStatus('shoulders').ratio})`
                              }}
                              className="transition-all duration-500"
                            />
                          </g>

                          {/* Bíceps Esquerdo */}
                          <path
                            d="M130,112 C136,120 138,135 134,145 C130,135 128,122 130,112 Z"
                            fill={selectedMuscle === 'Bíceps Esquerdo' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Bíceps Esquerdo' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Bíceps Esquerdo' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Bíceps Esquerdo' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Bíceps Esquerdo')}
                            style={{
                              transformOrigin: '133px 128px',
                              transform: `scale(${getMuscleStatus('bicepsL').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Bíceps Direito */}
                          <path
                            d="M70,112 C64,120 62,135 66,145 C70,135 72,122 70,112 Z"
                            fill={selectedMuscle === 'Bíceps Direito' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Bíceps Direito' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Bíceps Direito' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Bíceps Direito' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Bíceps Direito')}
                            style={{
                              transformOrigin: '67px 128px',
                              transform: `scale(${getMuscleStatus('bicepsR').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Abdomen / Abdômen */}
                          <path
                            d="M90,115 L110,115 L108,185 L92,185 Z"
                            fill={selectedMuscle === 'Abdomen' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Abdomen' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Abdomen' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Abdomen' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Abdomen')}
                            style={{
                              transformOrigin: '100px 150px',
                              transform: `scale(${getMuscleStatus('waist').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Coxa Esquerda */}
                          <path
                            d="M102,205 C112,205 120,225 116,275 C108,275 102,235 102,205 Z"
                            fill={selectedMuscle === 'Coxa Esquerda' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Coxa Esquerda' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Coxa Esquerda' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Coxa Esquerda' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Coxa Esquerda')}
                            style={{
                              transformOrigin: '111px 240px',
                              transform: `scale(${getMuscleStatus('thighL').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Coxa Direita */}
                          <path
                            d="M98,205 C88,205 80,225 84,275 C92,275 98,235 98,205 Z"
                            fill={selectedMuscle === 'Coxa Direita' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Coxa Direita' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Coxa Direita' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Coxa Direita' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Coxa Direita')}
                            style={{
                              transformOrigin: '89px 240px',
                              transform: `scale(${getMuscleStatus('thighR').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />
                        </>
                      )}

                      {/* CONDITIONAL MUSCLE GROUPS (Posterior View) */}
                      {viewMode === 'posterior' && (
                        <>
                          {/* Costas (Back / Trapezius & Lats) */}
                          <g
                            onClick={() => setSelectedMuscle('Costas / Dorsais')}
                            className="cursor-pointer"
                          >
                            <path
                              d="M80,80 L120,80 L125,130 L75,130 Z"
                              fill={selectedMuscle === 'Costas / Dorsais' ? '#00e676' : '#1e293b'}
                              fillOpacity={selectedMuscle === 'Costas / Dorsais' ? '0.4' : '0.15'}
                              stroke={selectedMuscle === 'Costas / Dorsais' ? '#00e676' : '#64748b'}
                              strokeWidth={selectedMuscle === 'Costas / Dorsais' ? '2.5' : '1.5'}
                              style={{
                                transformOrigin: '100px 105px',
                                transform: `scale(${getMuscleStatus('shoulders').ratio})`
                              }}
                              className="transition-all duration-500"
                            />
                          </g>

                          {/* Tríceps Esquerdo */}
                          <path
                            d="M130,112 C135,120 136,135 132,145 C128,135 127,122 130,112 Z"
                            fill={selectedMuscle === 'Tríceps Esquerdo' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Tríceps Esquerdo' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Tríceps Esquerdo' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Tríceps Esquerdo' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Tríceps Esquerdo')}
                            style={{
                              transformOrigin: '131px 128px',
                              transform: `scale(${getMuscleStatus('bicepsL').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Tríceps Direito */}
                          <path
                            d="M70,112 C65,120 64,135 68,145 C72,135 73,122 70,112 Z"
                            fill={selectedMuscle === 'Tríceps Direito' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Tríceps Direito' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Tríceps Direito' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Tríceps Direito' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Tríceps Direito')}
                            style={{
                              transformOrigin: '69px 128px',
                              transform: `scale(${getMuscleStatus('bicepsR').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Panturrilha Esquerda */}
                          <path
                            d="M110,290 C116,295 118,310 114,330 C108,330 106,310 110,290 Z"
                            fill={selectedMuscle === 'Panturrilha Esquerda' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Panturrilha Esquerda' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Panturrilha Esquerda' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Panturrilha Esquerda' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Panturrilha Esquerda')}
                            style={{
                              transformOrigin: '112px 310px',
                              transform: `scale(${getMuscleStatus('calfL').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />

                          {/* Panturrilha Direita */}
                          <path
                            d="M90,290 C84,295 82,310 86,330 C92,330 94,310 90,290 Z"
                            fill={selectedMuscle === 'Panturrilha Direita' ? '#00e676' : '#1e293b'}
                            fillOpacity={selectedMuscle === 'Panturrilha Direita' ? '0.4' : '0.15'}
                            stroke={selectedMuscle === 'Panturrilha Direita' ? '#00e676' : '#64748b'}
                            strokeWidth={selectedMuscle === 'Panturrilha Direita' ? '2.5' : '1.5'}
                            onClick={() => setSelectedMuscle('Panturrilha Direita')}
                            style={{
                              transformOrigin: '88px 310px',
                              transform: `scale(${getMuscleStatus('calfR').ratio})`
                            }}
                            className="cursor-pointer transition-all duration-500"
                          />
                        </>
                      )}
                    </svg>
                  </div>

                  {/* Muscle Detail Panel */}
                  <div className="flex-1 flex flex-col justify-center space-y-4 max-w-sm">
                    <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3 relative overflow-hidden">
                      <div className="absolute right-3 top-3 text-slate-700">
                        <Dumbbell size={32} />
                      </div>
                      
                      <span className="text-[10px] font-black tracking-widest text-primary uppercase font-mono">Grupo Muscular</span>
                      <h4 className="text-xl font-bold text-slate-100">{currentMuscle.name}</h4>
                      
                      <p className="text-xs text-slate-400 leading-relaxed min-h-[50px]">
                        {genderModel === 'male' ? currentMuscle.maleDesc : currentMuscle.femaleDesc}
                      </p>

                      <div className="pt-3 border-t border-slate-700/50 grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Antes (Fase 1)</p>
                          <p className="text-lg font-black text-slate-200">
                            {currentMuscle.getBeforeVal() ? `${currentMuscle.getBeforeVal()} cm` : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Depois (Fase 2)</p>
                          <p className="text-lg font-black text-primary">
                            {currentMuscle.getAfterVal() ? `${currentMuscle.getAfterVal()} cm` : '—'}
                          </p>
                        </div>
                      </div>

                      {recordBefore && recordAfter && (
                        <div className="pt-3">
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="text-slate-400">Evolução Líquida</span>
                            <span className={getMuscleStatus(currentMuscle.key).isGain ? 'text-green-400' : 'text-amber-400'}>
                              {getMuscleStatus(currentMuscle.key).percentChange > 0 ? '+' : ''}
                              {getMuscleStatus(currentMuscle.key).percentChange}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${getMuscleStatus(currentMuscle.key).isGain ? 'bg-primary' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, 50 + (getMuscleStatus(currentMuscle.key).percentChange * 1.5)))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-4 rounded-xl bg-slate-800/30 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5">
                      <Info size={16} className="text-primary shrink-0" />
                      <p className="leading-relaxed">
                        Selecione as fases de comparação na aba lateral direita para atualizar o modelo muscular e ver as fibras se expandirem.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Subtitle / visual overlay */}
                <div className="z-10 bg-slate-800/30 border border-slate-800/80 p-4 rounded-2xl flex items-center justify-between text-xs">
                  <span className="text-slate-400">Clique nas partes do corpo do esqueleto para analisar métricas.</span>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-[#00e676]" />
                    <span className="text-slate-200 font-bold">Fibras Mapeadas</span>
                  </div>
                </div>
              </div>

              {/* Photos Comparison Container */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="text-primary" size={20} />
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">Galeria de Comparação Visual</h3>
                  </div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">FOTOS DE EVOLUÇÃO</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Photo Before */}
                  <div className="relative rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 overflow-hidden aspect-[4/3] flex flex-col items-center justify-center p-4">
                    {recordBefore?.photoBefore ? (
                      <>
                        <img 
                          src={recordBefore.photoBefore} 
                          alt="Antes" 
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 hover:scale-105" 
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8 text-white">
                          <p className="text-xs font-bold">FOTO INICIAL</p>
                          <p className="text-[10px] opacity-75">{recordBefore.date}</p>
                        </div>
                      </>
                    ) : (
                      <div className="text-center space-y-1 text-slate-400">
                        <Camera size={24} className="mx-auto opacity-40" />
                        <p className="text-xs font-bold">Nenhuma Foto Inicial</p>
                        <p className="text-[10px] text-slate-400">Adicione uma imagem na nova medição.</p>
                      </div>
                    )}
                  </div>

                  {/* Photo After */}
                  <div className="relative rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 overflow-hidden aspect-[4/3] flex flex-col items-center justify-center p-4">
                    {recordAfter?.photoAfter ? (
                      <>
                        <img 
                          src={recordAfter.photoAfter} 
                          alt="Depois" 
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 hover:scale-105" 
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8 text-white">
                          <p className="text-xs font-bold text-primary">FOTO DE EVOLUÇÃO</p>
                          <p className="text-[10px] opacity-75">{recordAfter.date}</p>
                        </div>
                      </>
                    ) : (
                      <div className="text-center space-y-1 text-slate-400">
                        <Camera size={24} className="mx-auto opacity-40" />
                        <p className="text-xs font-bold">Nenhuma Foto de Evolução</p>
                        <p className="text-[10px] text-slate-400">Anexe fotos na nova medição para comparar.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Comparative Timeline / Records (Takes 5 Cols on desktop) */}
            <div className="xl:col-span-5 flex flex-col gap-6">
              
              {/* COMPARISON PHASE SELECTOR CARD */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold">
                  <ArrowLeftRight className="text-primary" size={20} />
                  <h3>Fases para Comparação</h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1.5">Ponto de Partida</label>
                    <select
                      value={recordBeforeId}
                      onChange={(e) => setRecordBeforeId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-800 dark:text-slate-200"
                    >
                      {records.length === 0 && <option value="">Sem registros</option>}
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.date} ({r.weight}kg)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1.5">Última Evolução</label>
                    <select
                      value={recordAfterId}
                      onChange={(e) => setRecordAfterId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-800 dark:text-slate-200"
                    >
                      {records.length === 0 && <option value="">Sem registros</option>}
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.date} ({r.weight}kg)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* DETAILED STATS COMPARISON GRID */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">Resultado das Medidas (cm)</h3>
                  <span className="text-[10px] font-mono font-bold py-1 px-2.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {records.length} avaliações
                  </span>
                </div>

                {records.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <Dumbbell className="mx-auto opacity-30" size={32} />
                    <p className="text-sm font-bold">Nenhum Registro de Medida</p>
                    <p className="text-xs">Registre a primeira avaliação muscular clicando em &quot;Nova Medição&quot;.</p>
                  </div>
                ) : (
                  <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
                    {muscles.filter(m => m.view === viewMode).map((m) => {
                      const beforeVal = m.getBeforeVal();
                      const afterVal = m.getAfterVal();
                      const diff = afterVal - beforeVal;
                      const hasEvolution = beforeVal > 0 && afterVal > 0;

                      return (
                        <div 
                          key={m.name}
                          onClick={() => setSelectedMuscle(m.name)}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${selectedMuscle === m.name ? 'bg-primary/5 border-primary/40 shadow-sm' : 'bg-slate-50/50 dark:bg-slate-900/30 border-slate-100 dark:border-slate-800 hover:bg-slate-100/50'}`}
                        >
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{m.name}</span>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                              <span>Inicial: {beforeVal ? `${beforeVal}cm` : '—'}</span>
                              <ArrowRight size={10} />
                              <span className="font-bold text-slate-700 dark:text-slate-300">Atual: {afterVal ? `${afterVal}cm` : '—'}</span>
                            </div>
                          </div>

                          {hasEvolution && (
                            <div className="text-right">
                              <span className={`text-xs font-black px-2 py-1 rounded-lg ${diff > 0 ? 'bg-green-100 dark:bg-green-950/50 text-green-600' : diff < 0 ? 'bg-red-100 dark:bg-red-950/50 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
                                {diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)} cm
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* TIMELINE OF RECENT MEASUREMENTS */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Calendar size={18} className="text-primary" />
                  <span>Histórico de Medições</span>
                </h3>

                {records.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Sem histórico cadastrado.</p>
                ) : (
                  <div className="relative border-l border-slate-200 dark:border-slate-800 pl-4 ml-2 space-y-4">
                    {records.map((r) => (
                      <div key={r.id} className="relative group">
                        {/* Bullet point indicator */}
                        <span className="absolute -left-[21px] top-1.5 flex h-2.5 w-2.5 rounded-full bg-primary border-2 border-white dark:border-slate-900" />
                        
                        <div className="flex items-start justify-between gap-2 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700 transition-colors">
                          <div className="space-y-1">
                            <p className="text-xs font-black text-slate-900 dark:text-slate-100">{r.date}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500">
                              <span className="flex items-center gap-1 font-bold">
                                <Scale size={10} />
                                {r.weight} kg
                              </span>
                              <span>•</span>
                              <span>Bíceps D: {r.bicepsR}cm</span>
                            </div>
                            {r.notes && (
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 italic">
                                &ldquo;{r.notes}&rdquo;
                              </p>
                            )}
                          </div>

                          <button
                            onClick={() => r.id && handleDeleteRecord(r.id)}
                            className="p-1.5 text-slate-400 hover:text-error hover:bg-error/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Deletar registro"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* NEW RECORD DIALOG / FORM */}
        <AnimatePresence>
          {showAddForm && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddForm(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
              >
                {/* Modal Header */}
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                      Cadastrar Evolução Muscular
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Paciente: <span className="font-bold text-primary">{selectedPatient?.name}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    ×
                  </button>
                </div>

                {/* Modal Form */}
                <form onSubmit={handleCreateRecord} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Data da Medição *</label>
                      <input
                        type="date"
                        required
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Peso Corporal (kg) *</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        placeholder="Ex: 82.5"
                        value={newWeight}
                        onChange={(e) => setNewWeight(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  {/* Muscle Metrics Section */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black tracking-wider uppercase text-slate-400">Perímetros Musculares (cm)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      
                      {/* Biceps L */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Bíceps Esquerdo *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 34"
                          value={newBicepsL}
                          onChange={(e) => setNewBicepsL(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Biceps R */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Bíceps Direito *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 34.5"
                          value={newBicepsR}
                          onChange={(e) => setNewBicepsR(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Chest */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tórax/Peito *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 100"
                          value={newChest}
                          onChange={(e) => setNewChest(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Thigh L */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Coxa Esquerda *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 58"
                          value={newThighL}
                          onChange={(e) => setNewThighL(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Thigh R */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Coxa Direita *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 58.5"
                          value={newThighR}
                          onChange={(e) => setNewThighR(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Ombros / Shoulders */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ombros *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 115"
                          value={newShoulders}
                          onChange={(e) => setNewShoulders(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Waist */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Abdomen/Cintura *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 85"
                          value={newWaist}
                          onChange={(e) => setNewWaist(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Calf L */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Panturrilha Esq. *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 38"
                          value={newCalfL}
                          onChange={(e) => setNewCalfL(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {/* Calf R */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Panturrilha Dir. *</label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          placeholder="Ex: 38"
                          value={newCalfR}
                          onChange={(e) => setNewCalfR(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Photo attachments */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black tracking-wider uppercase text-slate-400">Imagens Antropométricas (Opcional)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Photo before picker */}
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center flex flex-col items-center justify-center gap-2 aspect-[16/10] relative overflow-hidden cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
                        {newPhotoBefore ? (
                          <>
                            <img src={newPhotoBefore} alt="Before preview" className="absolute inset-0 w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setNewPhotoBefore('')}
                              className="absolute top-2 right-2 bg-black/60 hover:bg-black text-white p-1 rounded-full text-xs font-bold"
                            >
                              Remover
                            </button>
                          </>
                        ) : (
                          <>
                            <Camera className="text-slate-400" size={24} />
                            <div>
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Foto de Comparação (Antes)</p>
                              <p className="text-[10px] text-slate-400">PNG, JPG de progresso</p>
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileChange(e, 'before')}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                          </>
                        )}
                      </div>

                      {/* Photo after picker */}
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center flex flex-col items-center justify-center gap-2 aspect-[16/10] relative overflow-hidden cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
                        {newPhotoAfter ? (
                          <>
                            <img src={newPhotoAfter} alt="After preview" className="absolute inset-0 w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setNewPhotoAfter('')}
                              className="absolute top-2 right-2 bg-black/60 hover:bg-black text-white p-1 rounded-full text-xs font-bold"
                            >
                              Remover
                            </button>
                          </>
                        ) : (
                          <>
                            <Camera className="text-slate-400" size={24} />
                            <div>
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Foto de Comparação (Depois)</p>
                              <p className="text-[10px] text-slate-400">Anexe para ver o resultado lado a lado</p>
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileChange(e, 'after')}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Notas / Observações Clínicas</label>
                    <textarea
                      placeholder="Descreva detalhes como nível de gordura subcutânea, tônus muscular observado ou metas específicas desta avaliação..."
                      rows={3}
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Modal Action Buttons */}
                  <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 -mx-6 -mb-6">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-5 py-2.5 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-bold transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      <Save size={16} />
                      <span>{saving ? 'Salvando...' : 'Salvar Registro'}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
