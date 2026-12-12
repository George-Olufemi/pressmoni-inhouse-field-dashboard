import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Dependant = {
  name: string;
  relationship: string;
  dateOfBirth: string;
};

export type MemberForm = {
  personalInformation: {
    firstName: string;
    middleName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    maritalStatus: string;
    nationality: string;
    stateOfOrigin: string;
    religion: string;
    employerOrBusinessName: string;
  };
  contactInformation: {
    email: string;
    phoneNumber: string;
    alternativePhoneNumber: string;
  };
  memberImage: string;
  addresses: {
    residentialAddress: {
      address: string;
      city: string;
      state: string;
      country: string;
      postalCode: string;
    };
    businessAddress: {
      address: string;
      city: string;
      state: string;
      country: string;
      postalCode: string;
    };
  };
  familyInformation: {
    spouseName: string;
    spousePhoneNumber: string;
    numberOfChildren: number;
    dependants: Dependant[];
  };
  identificationInformation: {
    bvn: string;
    nin: string;
    passport: string;
    driversLicense: string;
    votersCard: string;
    identificationType: string;
    identificationNumber: string;
  };
  emergencyContact: {
    fullName: string;
    relationship: string;
    phoneNumber: string;
    alternativePhoneNumber: string;
    address: string;
  };
};

const emptyForm: MemberForm = {
  personalInformation: {
    firstName: "",
    middleName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    maritalStatus: "",
    nationality: "",
    stateOfOrigin: "",
    religion: "",
    employerOrBusinessName: "",
  },
  contactInformation: {
    email: "",
    phoneNumber: "",
    alternativePhoneNumber: "",
  },
  memberImage: "",
  addresses: {
    residentialAddress: {
      address: "",
      city: "",
      state: "",
      country: "Nigeria",
      postalCode: "",
    },
    businessAddress: {
      address: "",
      city: "",
      state: "",
      country: "Nigeria",
      postalCode: "",
    },
  },
  familyInformation: {
    spouseName: "",
    spousePhoneNumber: "",
    numberOfChildren: 0,
    dependants: [],
  },
  identificationInformation: {
    bvn: "",
    nin: "",
    passport: "",
    driversLicense: "",
    votersCard: "",
    identificationType: "NIN",
    identificationNumber: "",
  },
  emergencyContact: {
    fullName: "",
    relationship: "",
    phoneNumber: "",
    alternativePhoneNumber: "",
    address: "",
  },
};

type ObjectSection = Exclude<keyof MemberForm, "memberImage">;

type RegisterState = {
  form: MemberForm;
  step: number;
  setStep: (n: number) => void;
  update: <K extends keyof MemberForm>(
    section: K,
    updater: (prev: MemberForm[K]) => MemberForm[K],
  ) => void;
  setField: <
    S extends ObjectSection,
    F extends keyof MemberForm[S],
  >(
    section: S,
    field: F,
    value: MemberForm[S][F],
  ) => void;
  setMemberImage: (path: string) => void;
  reset: () => void;
};

export const useRegisterStore = create<RegisterState>()(
  persist(
    (set) => ({
      form: emptyForm,
      step: 1,
      setStep: (n) => set({ step: n }),
      update: (section, updater) =>
        set((state) => ({
          form: { ...state.form, [section]: updater(state.form[section]) },
        })),
      setField: (section, field, value) =>
        set((state) => ({
          form: {
            ...state.form,
            [section]: { ...state.form[section], [field]: value },
          },
        })),
      setMemberImage: (path) =>
        set((state) => ({ form: { ...state.form, memberImage: path } })),
      reset: () => set({ form: emptyForm, step: 1 }),
    }),
    { name: "pressmoni-register" },
  ),
);