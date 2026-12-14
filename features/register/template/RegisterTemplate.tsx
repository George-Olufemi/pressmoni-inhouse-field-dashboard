"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, Plus, Save, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import { useRegisterStore, type Dependant } from "@/store/registerStore";
import { createMember } from "@/collection/register";
import { uploadMemberImage } from "@/collection/register";

// --- constants ---

const STEPS = [
  { id: 1, label: "Identification", key: "identification" },
  { id: 2, label: "Personal", key: "personal" },
  { id: 3, label: "Contact", key: "contact" },
  { id: 4, label: "Address", key: "address" },
  { id: 5, label: "Family", key: "family" },
  { id: 6, label: "Emergency contact", key: "emergency" },
  { id: 7, label: "Photo", key: "photo" },
  { id: 8, label: "Review & consent", key: "review" },
];

const GENDERS = ["Male", "Female"];
const MARITAL = ["Single", "Married", "Divorced", "Widowed"];

// Exact values the backend accepts — do NOT change the `value` field.
const ID_TYPES = [
  { value: "NIN", label: "NIN" },
  { value: "Passport", label: "Passport" },
  { value: "DriversLicense", label: "Driver's License" },
  { value: "VotersCard", label: "Voter's Card" },
] as const;

type IDType = (typeof ID_TYPES)[number]["value"];

const VALID_ID_TYPES: readonly string[] = ID_TYPES.map((t) => t.value);

const RELIGIONS = [
  "Christianity",
  "Islam",
  "Traditional",
  "Other",
  "Prefer not to say",
];

const STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

// --- primitives ---

function Field({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label className="text-xs font-semibold text-slate-900">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

// --- page ---

export default function RegisterTemplate() {
  const router = useRouter();
  const { form, step, setStep, setField, update, setMemberImage, reset } =
    useRegisterStore();

  const [isPending, setIsPending] = useState(false);

  const pct = Math.round(((step - 1) / (STEPS.length - 1)) * 100);

  const goNext = () => {
    if (step < STEPS.length) setStep(step + 1);
  };
  const goBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const addDependant = () =>
    update("familyInformation", (f) => ({
      ...f,
      dependants: [
        ...f.dependants,
        { name: "", relationship: "", dateOfBirth: "" },
      ],
    }));

  const updateDependant = (i: number, patch: Partial<Dependant>) =>
    update("familyInformation", (f) => ({
      ...f,
      dependants: f.dependants.map((d, idx) =>
        idx === i ? { ...d, ...patch } : d,
      ),
    }));

  const removeDependant = (i: number) =>
    update("familyInformation", (f) => ({
      ...f,
      dependants: f.dependants.filter((_, idx) => idx !== i),
    }));

  const submit = async () => {
    const p = form.personalInformation;
    const c = form.contactInformation;
    const id = form.identificationInformation;
    const ec = form.emergencyContact;

    if (!id.bvn.trim()) {
      toast.add({
        title: "BVN required",
        description: "Enter the member's BVN in the Identification step.",
      });
      setStep(1);
      return;
    }
    if (!p.firstName || !p.lastName) {
      toast.add({
        title: "Missing fields",
        description: "Add the member's name.",
      });
      setStep(2);
      return;
    }
    if (!c.email || !c.phoneNumber) {
      toast.add({
        title: "Missing fields",
        description: "Add email and phone number.",
      });
      setStep(3);
      return;
    }
    if (
      !ec.fullName.trim() ||
      !ec.relationship.trim() ||
      !ec.phoneNumber.trim() ||
      !ec.address.trim()
    ) {
      toast.add({
        title: "Emergency contact required",
        description:
          "Fill in the emergency contact's name, relationship, phone, and address.",
      });
      setStep(6);
      return;
    }
    if (!form.memberImage || !form.memberImage.startsWith("http")) {
      toast.add({
        title: "Photo required",
        description: "Capture and upload the member's photo to continue.",
      });
      setStep(7);
      return;
    }

    // Sanitize ID type — never let an invalid value reach the backend.
    const idType: IDType = VALID_ID_TYPES.includes(id.identificationType)
      ? (id.identificationType as IDType)
      : "NIN";

    setIsPending(true);
    try {
      await createMember({
        personalInformation: {
          firstName: p.firstName,
          middleName: p.middleName,
          lastName: p.lastName,
          dateOfBirth: p.dateOfBirth,
          gender: p.gender,
          maritalStatus: p.maritalStatus,
          nationality: p.nationality,
          stateOfOrigin: p.stateOfOrigin,
          religion: p.religion,
          employerOrBusinessName: p.employerOrBusinessName,
        },
        contactInformation: {
          email: c.email,
          phoneNumber: c.phoneNumber,
          alternativePhoneNumber: c.alternativePhoneNumber,
        },
        memberImage: form.memberImage,
        addresses: {
          residentialAddress: {
            address: form.addresses.residentialAddress.address,
            city: form.addresses.residentialAddress.city,
            state: form.addresses.residentialAddress.state,
            country: form.addresses.residentialAddress.country,
            postalCode: form.addresses.residentialAddress.postalCode,
          },
          businessAddress: {
            address: form.addresses.businessAddress.address,
            city: form.addresses.businessAddress.city,
            state: form.addresses.businessAddress.state,
            country: form.addresses.businessAddress.country,
            postalCode: form.addresses.businessAddress.postalCode,
          },
        },
        familyInformation: {
          spouseName: form.familyInformation.spouseName,
          spousePhoneNumber: form.familyInformation.spousePhoneNumber,
          numberOfChildren:
            Number(form.familyInformation.numberOfChildren) || 0,
          dependants: form.familyInformation.dependants.map((d) => ({
            name: d.name,
            relationship: d.relationship,
            dateOfBirth: d.dateOfBirth,
          })),
        },
        identificationInformation: {
          bvn: id.bvn,
          nin: id.nin,
          passport: id.passport,
          driversLicense: id.driversLicense,
          votersCard: id.votersCard,
          identificationType: idType,
          identificationNumber: id.identificationNumber,
        },
        emergencyContact: {
          fullName: ec.fullName.trim(),
          relationship: ec.relationship.trim(),
          phoneNumber: ec.phoneNumber.trim(),
          alternativePhoneNumber: ec.alternativePhoneNumber.trim(),
          address: ec.address.trim(),
        },
      } as any);

      toast.add({
        title: "Member registered",
        description: "The member has been submitted for review.",
      });
      reset();
      router.push("/spaces/members");
    } catch (err) {
      toast.add({
        title: "Failed to register",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            New member registration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Progress saves automatically on this device as you type
          </p>
        </div>
        <Button
          variant="outline"
          className="w-fit gap-2"
          onClick={() => {
            toast.add({
              title: "Saved",
              description: "Your progress is saved on this device.",
            });
            router.push("/spaces");
          }}
        >
          <Save size={15} /> Save &amp; exit
        </Button>
      </section>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr] lg:gap-5">
        {/* Sidebar */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Step {step} of {STEPS.length}
            </span>
            <span className="tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-lime-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          <nav className="mt-5 space-y-1">
            {STEPS.map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setStep(s.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                    active
                      ? "bg-lime-100 font-semibold text-slate-900"
                      : done
                        ? "text-slate-700 hover:bg-slate-50"
                        : "text-slate-400 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                      done
                        ? "bg-lime-500 text-white"
                        : active
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {done ? <Check size={12} /> : s.id}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            <div className="flex items-start gap-2">
              <Save size={14} className="mt-0.5 shrink-0 text-slate-400" />
              Progress can be saved. You can leave and resume anytime.
            </div>
          </div>
        </aside>

        {/* Step content */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Step {step} of {STEPS.length}
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {STEPS[step - 1].label}
            </h2>
          </div>

          <div className="pt-5">
            {/* STEP 1 — Identification */}
            {step === 1 && (
              <div className="space-y-4">
                <Field label="Identification type" required>
                  <Select
                    value={
                      VALID_ID_TYPES.includes(
                        form.identificationInformation.identificationType,
                      )
                        ? form.identificationInformation.identificationType
                        : "NIN"
                    }
                    onValueChange={(v) =>
                      setField(
                        "identificationInformation",
                        "identificationType",
                        (v as IDType) ?? "NIN",
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                    <SelectContent>
                      {ID_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Identification number" required>
                  <Input
                    value={form.identificationInformation.identificationNumber}
                    onChange={(e) =>
                      setField(
                        "identificationInformation",
                        "identificationNumber",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. 12345678901"
                  />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="BVN" required>
                    <Input
                      value={form.identificationInformation.bvn}
                      onChange={(e) =>
                        setField(
                          "identificationInformation",
                          "bvn",
                          e.target.value,
                        )
                      }
                      placeholder="e.g. 12345678259"
                      inputMode="numeric"
                    />
                  </Field>
                  <Field label="NIN">
                    <Input
                      value={form.identificationInformation.nin}
                      onChange={(e) =>
                        setField(
                          "identificationInformation",
                          "nin",
                          e.target.value,
                        )
                      }
                      placeholder="e.g. 12345678137"
                      inputMode="numeric"
                    />
                  </Field>
                </div>

                <details className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                    Optional IDs
                  </summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Passport number">
                      <Input
                        value={form.identificationInformation.passport}
                        onChange={(e) =>
                          setField(
                            "identificationInformation",
                            "passport",
                            e.target.value,
                          )
                        }
                        placeholder="e.g. A0123456"
                      />
                    </Field>
                    <Field label="Driver's license">
                      <Input
                        value={form.identificationInformation.driversLicense}
                        onChange={(e) =>
                          setField(
                            "identificationInformation",
                            "driversLicense",
                            e.target.value,
                          )
                        }
                        placeholder="e.g. ABC-123456"
                      />
                    </Field>
                    <Field label="Voter's card" className="sm:col-span-2">
                      <Input
                        value={form.identificationInformation.votersCard}
                        onChange={(e) =>
                          setField(
                            "identificationInformation",
                            "votersCard",
                            e.target.value,
                          )
                        }
                        placeholder="e.g. VIN-0123456"
                      />
                    </Field>
                  </div>
                </details>
              </div>
            )}

            {/* STEP 2 — Personal */}
            {step === 2 && (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="First name" required>
                  <Input
                    value={form.personalInformation.firstName}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "firstName",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. Adaeze"
                  />
                </Field>
                <Field label="Middle name">
                  <Input
                    value={form.personalInformation.middleName}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "middleName",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. Chiamaka"
                  />
                </Field>
                <Field label="Last name" required>
                  <Input
                    value={form.personalInformation.lastName}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "lastName",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. Nwosu"
                  />
                </Field>
                <Field label="Date of birth" required>
                  <Input
                    type="date"
                    value={form.personalInformation.dateOfBirth}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "dateOfBirth",
                        e.target.value,
                      )
                    }
                  />
                </Field>
                <Field label="Gender" required>
                  <Select
                    value={form.personalInformation.gender}
                    onValueChange={(v) =>
                      setField("personalInformation", "gender", v ?? "")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDERS.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Marital status" required>
                  <Select
                    value={form.personalInformation.maritalStatus}
                    onValueChange={(v) =>
                      setField("personalInformation", "maritalStatus", v ?? "")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select marital status" />
                    </SelectTrigger>
                    <SelectContent>
                      {MARITAL.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Nationality" required>
                  <Input
                    value={form.personalInformation.nationality}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "nationality",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. Nigerian"
                  />
                </Field>
                <Field label="State of origin" required>
                  <Select
                    value={form.personalInformation.stateOfOrigin}
                    onValueChange={(v) =>
                      setField("personalInformation", "stateOfOrigin", v ?? "")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Religion">
                  <Select
                    value={form.personalInformation.religion}
                    onValueChange={(v) =>
                      setField("personalInformation", "religion", v ?? "")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select religion" />
                    </SelectTrigger>
                    <SelectContent>
                      {RELIGIONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field
                  label="Employer / business name"
                  className="sm:col-span-3"
                >
                  <Input
                    value={form.personalInformation.employerOrBusinessName}
                    onChange={(e) =>
                      setField(
                        "personalInformation",
                        "employerOrBusinessName",
                        e.target.value,
                      )
                    }
                    placeholder="Enter employer or business name"
                  />
                </Field>
              </div>
            )}

            {/* STEP 3 — Contact */}
            {step === 3 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" required className="sm:col-span-2">
                  <Input
                    type="email"
                    value={form.contactInformation.email}
                    onChange={(e) =>
                      setField("contactInformation", "email", e.target.value)
                    }
                    placeholder="e.g. name@example.com"
                  />
                </Field>
                <Field label="Phone number" required>
                  <Input
                    value={form.contactInformation.phoneNumber}
                    onChange={(e) =>
                      setField(
                        "contactInformation",
                        "phoneNumber",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. 08123456789"
                  />
                </Field>
                <Field label="Alternative phone">
                  <Input
                    value={form.contactInformation.alternativePhoneNumber}
                    onChange={(e) =>
                      setField(
                        "contactInformation",
                        "alternativePhoneNumber",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. 09087654321"
                  />
                </Field>
              </div>
            )}

            {/* STEP 4 — Address */}
            {step === 4 && (
              <div className="space-y-6">
                {(
                  [
                    ["residentialAddress", "Residential address"],
                    ["businessAddress", "Business address"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <h3 className="mb-3 text-sm font-semibold text-slate-900">
                      {label}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Street address" className="sm:col-span-2">
                        <Input
                          value={form.addresses[key].address}
                          onChange={(e) =>
                            update("addresses", (a) => ({
                              ...a,
                              [key]: { ...a[key], address: e.target.value },
                            }))
                          }
                          placeholder="e.g. 10 Ajara Road"
                        />
                      </Field>
                      <Field label="City">
                        <Input
                          value={form.addresses[key].city}
                          onChange={(e) =>
                            update("addresses", (a) => ({
                              ...a,
                              [key]: { ...a[key], city: e.target.value },
                            }))
                          }
                          placeholder="e.g. Badagry"
                        />
                      </Field>
                      <Field label="State">
                        <Select
                          value={form.addresses[key].state}
                          onValueChange={(v) =>
                            update("addresses", (a) => ({
                              ...a,
                              [key]: { ...a[key], state: v ?? "" },
                            }))
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent>
                            {STATES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Country">
                        <Input
                          value={form.addresses[key].country}
                          onChange={(e) =>
                            update("addresses", (a) => ({
                              ...a,
                              [key]: { ...a[key], country: e.target.value },
                            }))
                          }
                          placeholder="e.g. Nigeria"
                        />
                      </Field>
                      <Field label="Postal code">
                        <Input
                          value={form.addresses[key].postalCode}
                          onChange={(e) =>
                            update("addresses", (a) => ({
                              ...a,
                              [key]: { ...a[key], postalCode: e.target.value },
                            }))
                          }
                          placeholder="e.g. 103101"
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STEP 5 — Family */}
            {step === 5 && (
              <div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Spouse name">
                    <Input
                      value={form.familyInformation.spouseName}
                      onChange={(e) =>
                        setField(
                          "familyInformation",
                          "spouseName",
                          e.target.value,
                        )
                      }
                      placeholder="e.g. Jane Doe"
                    />
                  </Field>
                  <Field label="Spouse phone">
                    <Input
                      value={form.familyInformation.spousePhoneNumber}
                      onChange={(e) =>
                        setField(
                          "familyInformation",
                          "spousePhoneNumber",
                          e.target.value,
                        )
                      }
                      placeholder="e.g. 08098765432"
                    />
                  </Field>
                  <Field label="Number of children">
                    <Input
                      type="number"
                      min={0}
                      value={form.familyInformation.numberOfChildren || ""}
                      onChange={(e) =>
                        setField(
                          "familyInformation",
                          "numberOfChildren",
                          Number(e.target.value) || 0,
                        )
                      }
                      placeholder="e.g. 2"
                    />
                  </Field>
                </div>

                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Dependants
                    </h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addDependant}
                      className="gap-1.5"
                    >
                      <Plus size={14} /> Add
                    </Button>
                  </div>
                  {form.familyInformation.dependants.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No dependants added yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {form.familyInformation.dependants.map((d, i) => (
                        <div
                          key={i}
                          className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
                        >
                          <Input
                            placeholder="Full name"
                            value={d.name}
                            onChange={(e) =>
                              updateDependant(i, { name: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Relationship"
                            value={d.relationship}
                            onChange={(e) =>
                              updateDependant(i, {
                                relationship: e.target.value,
                              })
                            }
                          />
                          <Input
                            type="date"
                            value={d.dateOfBirth}
                            onChange={(e) =>
                              updateDependant(i, {
                                dateOfBirth: e.target.value,
                              })
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDependant(i)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6 — Emergency contact */}
            {step === 6 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    value={form.emergencyContact.fullName}
                    onChange={(e) =>
                      setField("emergencyContact", "fullName", e.target.value)
                    }
                    placeholder="e.g. James Doe"
                  />
                </Field>
                <Field label="Relationship" required>
                  <Input
                    value={form.emergencyContact.relationship}
                    onChange={(e) =>
                      setField(
                        "emergencyContact",
                        "relationship",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. Brother"
                  />
                </Field>
                <Field label="Phone number" required>
                  <Input
                    value={form.emergencyContact.phoneNumber}
                    onChange={(e) =>
                      setField(
                        "emergencyContact",
                        "phoneNumber",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. 08035555555"
                  />
                </Field>
                <Field label="Alternative phone">
                  <Input
                    value={form.emergencyContact.alternativePhoneNumber}
                    onChange={(e) =>
                      setField(
                        "emergencyContact",
                        "alternativePhoneNumber",
                        e.target.value,
                      )
                    }
                    placeholder="e.g. 08155555555"
                  />
                </Field>
                <Field label="Address" required className="sm:col-span-2">
                  <Textarea
                    rows={2}
                    value={form.emergencyContact.address}
                    onChange={(e) =>
                      setField("emergencyContact", "address", e.target.value)
                    }
                    placeholder="e.g. 15 Ajara Road, Badagry, Lagos"
                  />
                </Field>
              </div>
            )}

            {/* STEP 7 — Photo */}
            {step === 7 && (
              <StepPersonalPhoto
                memberImage={form.memberImage}
                setMemberImage={setMemberImage}
              />
            )}

            {/* STEP 8 — Review */}
            {step === 8 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Review the information below, then submit to finish. Progress
                  is saved locally so you can resume later.
                </p>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <ReviewItem
                    label="Name"
                    value={`${form.personalInformation.firstName} ${form.personalInformation.middleName} ${form.personalInformation.lastName}`}
                  />
                  <ReviewItem
                    label="Date of birth"
                    value={form.personalInformation.dateOfBirth}
                  />
                  <ReviewItem
                    label="ID type"
                    value={
                      ID_TYPES.find(
                        (t) =>
                          t.value ===
                          form.identificationInformation.identificationType,
                      )?.label ??
                      form.identificationInformation.identificationType
                    }
                  />
                  <ReviewItem
                    label="ID number"
                    value={form.identificationInformation.identificationNumber}
                  />
                  <ReviewItem
                    label="BVN"
                    value={form.identificationInformation.bvn}
                  />
                  <ReviewItem
                    label="NIN"
                    value={form.identificationInformation.nin}
                  />
                  <ReviewItem
                    label="Email"
                    value={form.contactInformation.email}
                  />
                  <ReviewItem
                    label="Phone"
                    value={form.contactInformation.phoneNumber}
                  />
                  <ReviewItem
                    label="Residential"
                    value={`${form.addresses.residentialAddress.address}, ${form.addresses.residentialAddress.city}`}
                  />
                  <ReviewItem
                    label="Business"
                    value={`${form.addresses.businessAddress.address}, ${form.addresses.businessAddress.city}`}
                  />
                  <ReviewItem
                    label="Emergency contact"
                    value={`${form.emergencyContact.fullName} (${form.emergencyContact.relationship})`}
                  />
                  <ReviewItem
                    label="Photo"
                    value={form.memberImage ? "Captured" : "Not yet"}
                  />
                </dl>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="outline"
              onClick={goBack}
              disabled={step === 1}
              className="w-full sm:w-auto"
            >
              Back
            </Button>
            {step < STEPS.length ? (
              <Button onClick={goNext} className="w-full sm:w-auto">
                Continue
              </Button>
            ) : (
              <Button
                onClick={submit}
                disabled={isPending}
                className="w-full gap-2 sm:w-auto"
              >
                {isPending ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                {isPending ? "Submitting…" : "Submit registration"}
              </Button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

// --- photo step ---

function StepPersonalPhoto({
  memberImage,
  setMemberImage,
}: {
  memberImage: string;
  setMemberImage: (path: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const closeCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsCameraOpen(false);
  }, []);

  const openCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" }, // back camera
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Please allow camera access.";
      setCameraError(msg);
      toast.add({ title: "Camera unavailable", description: msg });
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) {
      toast.add({
        title: "Camera not ready",
        description: "Please wait a moment and try again.",
      });
      return;
    }

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) {
      toast.add({ title: "Failed to capture photo" });
      return;
    }

    const file = new File([blob], `member-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });

    setIsUploading(true);
    try {
      const url = await uploadMemberImage(file);
      setMemberImage(url);
      toast.add({
        title: "Photo uploaded",
        description: "The member photo has been attached to the record.",
      });
      closeCamera();
    } catch (err) {
      toast.add({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const hasUploaded = !!memberImage && memberImage.startsWith("http");

  return (
    <div>
      <div className="flex items-center gap-2">
        <h3 className="text-base font-bold text-slate-900">
          Take the member&apos;s photo
        </h3>
        <span className="text-destructive">*</span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Use the device camera to take a clear photo of the member&apos;s face.
        This photo is saved to their profile.
      </p>

      {!isCameraOpen && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-start">
          <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-200">
            {hasUploaded ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={memberImage}
                alt="Member preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera size={32} className="text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2 text-[11px]">
              {["Face the camera", "Good light", "No hat or glasses"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600"
                  >
                    {tag}
                  </span>
                ),
              )}
            </div>
            <Button
              onClick={openCamera}
              disabled={isUploading}
              className="mt-4 w-full gap-2 sm:w-auto"
            >
              {isUploading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Camera size={15} />
              )}
              {isUploading
                ? "Uploading…"
                : hasUploaded
                  ? "Retake photo"
                  : "Open camera"}
            </Button>
            {hasUploaded && (
              <p className="mt-2 text-xs text-emerald-600 flex items-center gap-1">
                <Check size={12} /> Photo uploaded successfully
              </p>
            )}
          </div>
        </div>
      )}

      {cameraError && (
        <p className="mt-3 text-xs text-rose-600">{cameraError}</p>
      )}

      {isCameraOpen && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-black">
          <div className="relative w-full bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full max-h-[70vh] object-contain"
            />
            <canvas ref={canvasRef} className="hidden" />
          </div>
          <div className="flex items-center justify-between gap-2 bg-white p-3">
            <button
              type="button"
              onClick={closeCamera}
              disabled={isUploading}
              className="flex items-center gap-1 text-sm font-semibold text-slate-600 hover:underline disabled:opacity-50"
            >
              <X size={14} /> Cancel
            </button>
            <Button
              type="button"
              onClick={capture}
              disabled={isUploading}
              className="gap-2"
            >
              {isUploading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Camera size={15} />
              )}
              {isUploading ? "Uploading…" : "Capture photo"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 wrap-break-word text-sm font-medium text-slate-900">
        {value || "—"}
      </dd>
    </div>
  );
}
