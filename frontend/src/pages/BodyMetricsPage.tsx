import { useEffect, useState, type FormEvent } from "react";
import AppLayout from "../components/AppLayout";
import {
  getBodyMetrics,
  createBodyMetric,
  updateBodyMetric,
  deleteBodyMetric,
  type BodyMetric,
  type BodyMetricRequest,
} from "../api/bodyMetrics";

const emptyForm = {
  weightKg: "",
  heightCm: "",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function BodyMetricsPage() {
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadMetrics = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getBodyMetrics();
      setMetrics(data);
    } catch {
      setError("Не удалось загрузить историю замеров.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const latestMetric = metrics[0];

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (metric: BodyMetric) => {
    setForm({
      weightKg: metric.weightKg?.toString() ?? "",
      heightCm: metric.heightCm?.toString() ?? "",
    });
    setEditingId(metric.id);
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const weightKg =
      form.weightKg.trim() === "" ? null : Number(form.weightKg);

    const heightCm =
      form.heightCm.trim() === "" ? null : Number(form.heightCm);

    if (weightKg === null && heightCm === null) {
      setError("Укажи хотя бы один показатель.");
      return;
    }

    if (
      weightKg !== null &&
      (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 500)
    ) {
      setError("Вес должен быть от 0.1 до 500 кг.");
      return;
    }

    if (
      heightCm !== null &&
      (!Number.isFinite(heightCm) || heightCm < 30 || heightCm > 300)
    ) {
      setError("Рост должен быть от 30 до 300 см.");
      return;
    }

    const request: BodyMetricRequest = {
      weightKg,
      heightCm,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateBodyMetric(editingId, request);
      } else {
        await createBodyMetric(request);
      }

      closeForm();
      await loadMetrics();
    } catch {
      setError("Не удалось сохранить замер. Проверь введённые данные.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Ты действительно хочешь удалить этот замер?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteBodyMetric(id);
      await loadMetrics();
    } catch {
      setError("Не удалось удалить замер.");
    }
  };

  return (
    <AppLayout title="Показатели тела">
      <div className="body-metrics-page">
        <div className="body-metrics-toolbar">
          <div>
            <p className="body-metrics-subtitle">
              Отслеживай изменения своего тела.
            </p>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={openCreateForm}
          >
            + Добавить замер
          </button>
        </div>

        {error && (
          <div className="body-metrics-error">
            {error}
          </div>
        )}

        {showForm && (
          <section className="body-metrics-form-card">
            <h2>
              {editingId !== null ? "Редактировать замер" : "Новый замер"}
            </h2>

            <form onSubmit={handleSubmit}>
              <div className="body-metrics-form-grid">
                <label>
                  Вес (кг)
                  <input
                    type="number"
                    min="0.1"
                    max="500"
                    step="0.01"
                    placeholder="Например, 75.5"
                    value={form.weightKg}
                    onChange={(event) =>
                      setForm({ ...form, weightKg: event.target.value })
                    }
                  />
                </label>

                <label>
                  Рост (см)
                  <input
                    type="number"
                    min="30"
                    max="300"
                    step="0.01"
                    placeholder="Например, 180"
                    value={form.heightCm}
                    onChange={(event) =>
                      setForm({ ...form, heightCm: event.target.value })
                    }
                  />
                </label>
              </div>

              <p className="body-metrics-hint">
                Можно указать только вес, только рост или оба показателя.
              </p>

              <div className="body-metrics-form-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? "Сохранение..." : "Сохранить"}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Отмена
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="body-metrics-overview">
          <div className="body-metric-card">
            <span className="body-metric-label">Последний вес</span>
            <strong>
              {latestMetric?.weightKg != null
                ? `${latestMetric.weightKg} кг`
                : "—"}
            </strong>
          </div>

          <div className="body-metric-card">
            <span className="body-metric-label">Последний рост</span>
            <strong>
              {latestMetric?.heightCm != null
                ? `${latestMetric.heightCm} см`
                : "—"}
            </strong>
          </div>

          <div className="body-metric-card">
            <span className="body-metric-label">Всего замеров</span>
            <strong>{metrics.length}</strong>
          </div>
        </section>

        <section className="body-metrics-history">
          <div className="body-metrics-history-header">
            <h2>История замеров</h2>
          </div>

          {loading ? (
            <p className="body-metrics-empty">Загрузка...</p>
          ) : metrics.length === 0 ? (
            <div className="body-metrics-empty">
              <h3>Пока нет замеров</h3>
              <p>Добавь первый замер, чтобы отслеживать свои показатели.</p>
            </div>
          ) : (
            <div className="body-metrics-list">
              {metrics.map((metric) => (
                <article className="body-metric-row" key={metric.id}>
                  <div className="body-metric-info">
                    <span className="body-metric-date">
                      {formatDate(metric.measuredAt)}
                    </span>

                    <div className="body-metric-values">
                      {metric.weightKg != null && (
                        <span>
                          <strong>{metric.weightKg}</strong> кг
                        </span>
                      )}

                      {metric.heightCm != null && (
                        <span>
                          <strong>{metric.heightCm}</strong> см
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="body-metric-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => openEditForm(metric)}
                    >
                      Изменить
                    </button>

                    <button
                      type="button"
                      className="danger-button"
                      onClick={() => handleDelete(metric.id)}
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default BodyMetricsPage;