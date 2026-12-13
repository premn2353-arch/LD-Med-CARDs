import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { MongooseModels } from '../models/mongooseModels.ts';
import type {
  User,
  PatientProfile,
  DoctorProfile,
  HospitalProfile,
  Department,
  HospitalStaff,
  MedicalRecord,
  Prescription,
  Allergy,
  Medication,
  Appointment,
  Consent,
  EmergencyToken,
  Notification,
  AuditLog,
  PlatformSettings,
  ContactInquiry,
} from '../types/domain.ts';

export interface StoreSchema {
  users: User[];
  patientProfiles: PatientProfile[];
  doctorProfiles: DoctorProfile[];
  hospitalProfiles: HospitalProfile[];
  departments: Department[];
  hospitalStaff: HospitalStaff[];
  medicalRecords: MedicalRecord[];
  prescriptions: Prescription[];
  allergies: Allergy[];
  medications: Medication[];
  appointments: Appointment[];
  consents: Consent[];
  emergencyTokens: EmergencyToken[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  platformSettings: PlatformSettings[];
  contactInquiries: ContactInquiry[];
}

export type CollectionName = keyof StoreSchema;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'mediprofile-store.json');

function emptyStore(): StoreSchema {
  return {
    users: [],
    patientProfiles: [],
    doctorProfiles: [],
    hospitalProfiles: [],
    departments: [],
    hospitalStaff: [],
    medicalRecords: [],
    prescriptions: [],
    allergies: [],
    medications: [],
    appointments: [],
    consents: [],
    emergencyTokens: [],
    notifications: [],
    auditLogs: [],
    platformSettings: [],
    contactInquiries: [],
  };
}

let useMongo = false;
let memoryStore: StoreSchema = emptyStore();

function loadDiskStore(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreSchema>;
      return { ...emptyStore(), ...parsed };
    }
  } catch (err) {
    console.error('[DB] Failed to load local store, starting fresh:', err);
  }
  return emptyStore();
}

function saveDiskStore() {
  if (useMongo) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('[DB] Failed to persist local store:', err);
  }
}

export async function connectDatabase(): Promise<{ engine: 'mongodb' | 'local-json' }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri && uri !== 'local') {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      useMongo = true;
      console.log('[DB] Connected to MongoDB via Mongoose ODM');
      return { engine: 'mongodb' };
    } catch {
      console.warn('[DB] MongoDB not reachable at MONGODB_URI — using persistent local JSON store at ./data/mediprofile-store.json');
      useMongo = false;
    }
  }
  memoryStore = loadDiskStore();
  return { engine: 'local-json' };
}

export function getDatabaseEngine(): 'mongodb' | 'local-json' {
  return useMongo ? 'mongodb' : 'local-json';
}

function matchesFilter<T extends Record<string, any>>(item: T, filter?: Partial<T>): boolean {
  if (!filter) return true;
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue;
    if (item[key] !== value) return false;
  }
  return true;
}

function stripMongoInternal<T>(doc: any): T {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj._id;
  delete obj.__v;
  return obj as T;
}

class Repository<K extends CollectionName> {
  private name: K;

  constructor(name: K) {
    this.name = name;
  }

  async find(filter?: Partial<StoreSchema[K][number]>): Promise<StoreSchema[K][number][]> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      const docs = await model.find((filter || {}) as any).lean();
      return docs.map((d) => stripMongoInternal<StoreSchema[K][number]>(d));
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    return list.filter((item) => matchesFilter(item as any, filter as any)).map((item) => structuredClone(item));
  }

  async findOne(filter: Partial<StoreSchema[K][number]>): Promise<StoreSchema[K][number] | null> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      const doc = await model.findOne(filter as any).lean();
      return doc ? stripMongoInternal<StoreSchema[K][number]>(doc) : null;
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    const found = list.find((item) => matchesFilter(item as any, filter as any));
    return found ? structuredClone(found) : null;
  }

  async findById(id: string): Promise<StoreSchema[K][number] | null> {
    return this.findOne({ id } as any);
  }

  async create(item: StoreSchema[K][number]): Promise<StoreSchema[K][number]> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      const created = await model.create(item);
      return stripMongoInternal<StoreSchema[K][number]>(created);
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    const copy = structuredClone(item);
    list.push(copy);
    saveDiskStore();
    return structuredClone(copy);
  }

  async updateById(
    id: string,
    patch: Partial<StoreSchema[K][number]>
  ): Promise<StoreSchema[K][number] | null> {
    const updatedPatch = { ...patch, updatedAt: new Date().toISOString() };
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      const updated = await model.findOneAndUpdate({ id }, { $set: updatedPatch }, { new: true }).lean();
      return updated ? stripMongoInternal<StoreSchema[K][number]>(updated) : null;
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    const idx = list.findIndex((i: any) => i.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updatedPatch };
    saveDiskStore();
    return structuredClone(list[idx]);
  }

  async deleteById(id: string): Promise<boolean> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      const res = await model.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    const idx = list.findIndex((i: any) => i.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    saveDiskStore();
    return true;
  }

  async count(filter?: Partial<StoreSchema[K][number]>): Promise<number> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      return model.countDocuments((filter || {}) as any);
    }
    const list = memoryStore[this.name] as StoreSchema[K][number][];
    return list.filter((item) => matchesFilter(item as any, filter as any)).length;
  }

  async clearAll(): Promise<void> {
    if (useMongo) {
      const model = MongooseModels[this.name] as mongoose.Model<any>;
      await model.deleteMany({});
      return;
    }
    (memoryStore[this.name] as any[]) = [];
    saveDiskStore();
  }
}

export const db = {
  users: new Repository('users'),
  patientProfiles: new Repository('patientProfiles'),
  doctorProfiles: new Repository('doctorProfiles'),
  hospitalProfiles: new Repository('hospitalProfiles'),
  departments: new Repository('departments'),
  hospitalStaff: new Repository('hospitalStaff'),
  medicalRecords: new Repository('medicalRecords'),
  prescriptions: new Repository('prescriptions'),
  allergies: new Repository('allergies'),
  medications: new Repository('medications'),
  appointments: new Repository('appointments'),
  consents: new Repository('consents'),
  emergencyTokens: new Repository('emergencyTokens'),
  notifications: new Repository('notifications'),
  auditLogs: new Repository('auditLogs'),
  platformSettings: new Repository('platformSettings'),
  contactInquiries: new Repository('contactInquiries'),
};
