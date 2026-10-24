import { supabase } from './supabase';
import { isMockEnabled, setForceMock } from './mock-db';

export interface EvolutionRecord {
  id?: string;
  patientId: string;
  patientName: string;
  date: string; // YYYY-MM-DD
  weight: number;
  bicepsL: number;
  bicepsR: number;
  chest: number;
  thighL: number;
  thighR: number;
  waist: number;
  shoulders: number;
  calfL: number;
  calfR: number;
  notes?: string;
  photoBefore?: string; // base64 or URL
  photoAfter?: string; // base64 or URL
  createdAt?: string;
}

const STORAGE_KEY = 'mock_evolution_records';

const handleFetchError = <T>(error: any, fallback: () => T): T | Promise<T> => {
  const msg = error.message || String(error);
  if (msg.includes('Failed to fetch') || msg.includes('fetch') || msg.includes('NetworkError') || msg.includes('network')) {
    console.warn('Network or fetch error detected with Supabase. Switching to local mock state.', error);
    setForceMock(true);
    return fallback();
  }
  throw error;
};

// Seed initial mock records if empty
const getMockRecords = (): EvolutionRecord[] => {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }

  // Create initial demo records for existing patients if any
  const defaultRecords: EvolutionRecord[] = [
    {
      id: 'demo-eval-1',
      patientId: 'demo-patient-1',
      patientName: 'Felipe Melo',
      date: '2026-05-10',
      weight: 85,
      bicepsL: 32,
      bicepsR: 32.5,
      chest: 98,
      thighL: 55,
      thighR: 55.5,
      waist: 90,
      shoulders: 112,
      calfL: 37,
      calfR: 37,
      notes: 'Avaliação inicial do paciente. Iniciando foco em hipertrofia de membros superiores e redução de gordura abdominal.',
      photoBefore: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&auto=format&fit=crop&q=60',
      photoAfter: '',
      createdAt: new Date('2026-05-10T10:00:00.000Z').toISOString()
    },
    {
      id: 'demo-eval-2',
      patientId: 'demo-patient-1',
      patientName: 'Felipe Melo',
      date: '2026-06-10',
      weight: 83.5,
      bicepsL: 34.5,
      bicepsR: 35,
      chest: 102,
      thighL: 56,
      thighR: 56.5,
      waist: 85,
      shoulders: 116,
      calfL: 38,
      calfR: 38,
      notes: 'Evolução fantástica após 30 dias de consistência na dieta e treinos! Aumento expressivo de massa muscular nos braços e peitoral, com perda considerável de cintura.',
      photoBefore: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&auto=format&fit=crop&q=60',
      photoAfter: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&auto=format&fit=crop&q=60',
      createdAt: new Date('2026-06-10T10:00:00.000Z').toISOString()
    }
  ];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultRecords));
  return defaultRecords;
};

const saveMockRecords = (records: EvolutionRecord[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }
};

export const EvolutionService = {
  async getAll(): Promise<EvolutionRecord[]> {
    const runMockFallback = () => {
      return getMockRecords();
    };

    if (isMockEnabled()) {
      return runMockFallback();
    }

    try {
      const { data, error } = await supabase
        .from('evolution_records')
        .select('*')
        .order('date', { ascending: false });

      if (error) {
        if (error.message.includes('does not exist') || error.message.includes('Could not find')) {
          // Schema does not have this table, fallback to mock seamlessly
          return runMockFallback();
        }
        throw error;
      }

      return (data || []).map(r => ({
        id: r.id,
        patientId: r.patient_id,
        patientName: r.patient_name,
        date: r.date,
        weight: Number(r.weight),
        bicepsL: Number(r.biceps_l),
        bicepsR: Number(r.biceps_r),
        chest: Number(r.chest),
        thighL: Number(r.thigh_l),
        thighR: Number(r.thigh_r),
        waist: Number(r.waist),
        shoulders: Number(r.shoulders),
        calfL: Number(r.calf_l),
        calfR: Number(r.calf_r),
        notes: r.notes,
        photoBefore: r.photo_before,
        photoAfter: r.photo_after,
        createdAt: r.created_at
      }));
    } catch (err: any) {
      return handleFetchError(err, runMockFallback);
    }
  },

  async getByPatientId(patientId: string): Promise<EvolutionRecord[]> {
    const all = await this.getAll();
    return all.filter(r => r.patientId === patientId).sort((a, b) => a.date.localeCompare(b.date));
  },

  async create(record: Omit<EvolutionRecord, 'id' | 'createdAt'>): Promise<EvolutionRecord> {
    const runMockFallback = () => {
      const records = getMockRecords();
      const newRecord: EvolutionRecord = {
        ...record,
        id: `eval-${Date.now()}`,
        createdAt: new Date().toISOString()
      };
      records.push(newRecord);
      saveMockRecords(records);
      return newRecord;
    };

    if (isMockEnabled()) {
      return runMockFallback();
    }

    try {
      const dbData = {
        patient_id: record.patientId,
        patient_name: record.patientName,
        date: record.date,
        weight: record.weight,
        biceps_l: record.bicepsL,
        biceps_r: record.bicepsR,
        chest: record.chest,
        thigh_l: record.thighL,
        thigh_r: record.thighR,
        waist: record.waist,
        shoulders: record.shoulders,
        calf_l: record.calfL,
        calf_r: record.calfR,
        notes: record.notes,
        photo_before: record.photoBefore,
        photo_after: record.photoAfter
      };

      const { data, error } = await supabase
        .from('evolution_records')
        .insert([dbData])
        .select()
        .single();

      if (error) {
        throw error;
      }

      return {
        id: data.id,
        patientId: data.patient_id,
        patientName: data.patient_name,
        date: data.date,
        weight: Number(data.weight),
        bicepsL: Number(data.biceps_l),
        bicepsR: Number(data.biceps_r),
        chest: Number(data.chest),
        thighL: Number(data.thigh_l),
        thighR: Number(data.thigh_r),
        waist: Number(data.waist),
        shoulders: Number(data.shoulders),
        calfL: Number(data.calf_l),
        calfR: Number(data.calf_r),
        notes: data.notes,
        photoBefore: data.photo_before,
        photoAfter: data.photo_after,
        createdAt: data.created_at
      };
    } catch (err: any) {
      return handleFetchError(err, runMockFallback);
    }
  },

  async update(id: string, record: Partial<EvolutionRecord>): Promise<EvolutionRecord> {
    const runMockFallback = () => {
      const records = getMockRecords();
      const index = records.findIndex(r => r.id === id);
      if (index === -1) throw new Error('Record not found');
      
      const updated = {
        ...records[index],
        ...record
      };
      records[index] = updated;
      saveMockRecords(records);
      return updated;
    };

    if (isMockEnabled()) {
      return runMockFallback();
    }

    try {
      const dbData: any = {};
      if (record.weight !== undefined) dbData.weight = record.weight;
      if (record.bicepsL !== undefined) dbData.biceps_l = record.bicepsL;
      if (record.bicepsR !== undefined) dbData.biceps_r = record.bicepsR;
      if (record.chest !== undefined) dbData.chest = record.chest;
      if (record.thighL !== undefined) dbData.thigh_l = record.thighL;
      if (record.thighR !== undefined) dbData.thigh_r = record.thighR;
      if (record.waist !== undefined) dbData.waist = record.waist;
      if (record.shoulders !== undefined) dbData.shoulders = record.shoulders;
      if (record.calfL !== undefined) dbData.calf_l = record.calfL;
      if (record.calfR !== undefined) dbData.calf_r = record.calfR;
      if (record.notes !== undefined) dbData.notes = record.notes;
      if (record.photoBefore !== undefined) dbData.photo_before = record.photoBefore;
      if (record.photoAfter !== undefined) dbData.photo_after = record.photoAfter;

      const { data, error } = await supabase
        .from('evolution_records')
        .update(dbData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return {
        id: data.id,
        patientId: data.patient_id,
        patientName: data.patient_name,
        date: data.date,
        weight: Number(data.weight),
        bicepsL: Number(data.biceps_l),
        bicepsR: Number(data.biceps_r),
        chest: Number(data.chest),
        thighL: Number(data.thigh_l),
        thighR: Number(data.thigh_r),
        waist: Number(data.waist),
        shoulders: Number(data.shoulders),
        calfL: Number(data.calf_l),
        calfR: Number(data.calf_r),
        notes: data.notes,
        photoBefore: data.photo_before,
        photoAfter: data.photo_after,
        createdAt: data.created_at
      };
    } catch (err: any) {
      return handleFetchError(err, runMockFallback);
    }
  },

  async delete(id: string): Promise<void> {
    const runMockFallback = () => {
      const records = getMockRecords();
      const filtered = records.filter(r => r.id !== id);
      saveMockRecords(filtered);
    };

    if (isMockEnabled()) {
      return runMockFallback();
    }

    try {
      const { error } = await supabase
        .from('evolution_records')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (err: any) {
      return handleFetchError(err, runMockFallback);
    }
  }
};
