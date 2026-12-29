import { useState, useEffect } from "react";
import {useParams} from "react-router-dom";
import { FormPageLayout } from "../components/FormPageLayout";
import { ManufacturerForm, type ManufacturerFormValues } from "../components/forms/ManufacturerForm";
import { TypeIdPrefixModal } from "../components/TypeIdPrefixModal";
import {useWorkspaceNavigate} from "../hooks/useWorkspaceNavigate";
import {
  fetchManufacturer,
  createManufacturer,
  updateManufacturer,
  deleteManufacturer,
  fetchTypeIdChanges,
  type TypeIdChanges,
} from "../api/manufacturers";

function parseErrors(err: unknown): string {
  try {
    const obj = JSON.parse((err as Error).message);
    if (typeof obj === "object") {
      return Object.entries(obj)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
        .join("\n");
    }
  } catch { /* fall through */ }
  return String(err);
}

export function ManufacturerFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useWorkspaceNavigate();
  const isEdit = Boolean(id);

  const [values, setValues] = useState<ManufacturerFormValues>({ name: "", code: "", url: "", logo: null });
  const [savedCode, setSavedCode] = useState("");
  // Set while asking whether to change the prefix of existing Type IDs.
  const [preview, setPreview] = useState<TypeIdChanges | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchManufacturer(Number(id))
      .then((m) => {
        setValues({ name: m.name, code: m.code ?? "", url: m.url ?? "", logo: null });
        setSavedCode(m.code ?? "");
      })
      .catch(() => setFormError("Failed to load manufacturer."));
  }, [id]);

  function handleChange(field: keyof ManufacturerFormValues, value: string | File | null) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newCode = values.code.trim();
    if (!isEdit || !savedCode || !newCode || newCode === savedCode) {
      await save(false);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const found = await fetchTypeIdChanges(Number(id), newCode);
      if (found.changes.length > 0) {
        setPreview(found);
        return;
      }
    } catch (err) {
      setFormError(parseErrors(err));
      return;
    } finally {
      setSubmitting(false);
    }
    await save(false);
  }

  async function save(updateTypeIds: boolean) {
    setSubmitting(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("name", values.name);
      fd.append("code", values.code);
      fd.append("url", values.url);
      if (values.logo) fd.append("logo", values.logo);
      if (updateTypeIds) fd.append("update_type_ids", "true");

      if (isEdit) {
        await updateManufacturer(Number(id), fd);
      } else {
        await createManufacturer(fd);
      }
      navigate("/manufacturers");
    } catch (err) {
      setPreview(null);
      setFormError(parseErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this manufacturer? This cannot be undone.")) return;
    try {
      await deleteManufacturer(Number(id));
      navigate("/manufacturers");
    } catch (err) {
      setFormError(parseErrors(err));
    }
  }

  return (
    <>
    <FormPageLayout
      title={isEdit ? "Edit Manufacturer" : "New Manufacturer"}
      onSubmit={handleSubmit}
      onDelete={isEdit ? handleDelete : undefined}
      submitting={submitting}
      error={formError}
    >
      <ManufacturerForm values={values} onChange={handleChange} errors={errors} suggestCode={!isEdit} />
    </FormPageLayout>
    {preview && (
      <TypeIdPrefixModal
        oldCode={savedCode}
        newCode={values.code.trim()}
        preview={preview}
        submitting={submitting}
        onSave={save}
        onCancel={() => setPreview(null)}
      />
    )}
    </>
  );
}
