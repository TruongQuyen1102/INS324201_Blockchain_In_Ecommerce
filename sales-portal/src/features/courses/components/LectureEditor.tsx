import { useState } from 'react';
import { Button, InputField, MaterialIcon } from '../../../components';
import type { CourseLecture, CourseModule } from '../../../domain/course.types';

interface LectureEditorProps {
  modules: CourseModule[];
  onChange: (nextModules: CourseModule[]) => void;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function LectureEditor({ modules, onChange }: LectureEditorProps) {
  const [editingLectureId, setEditingLectureId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDuration, setDraftDuration] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [lectureError, setLectureError] = useState<string | undefined>();

  const activeModule: CourseModule = modules[0] ?? {
    moduleId: generateId('mod'),
    title: 'Module 1: Core Curriculum',
    lectures: [],
  };

  const ensureModuleList = (
    nextLectures: CourseLecture[],
    moduleTitle?: string,
  ): CourseModule[] => {
    const base: CourseModule = {
      ...activeModule,
      title: moduleTitle ?? activeModule.title,
      lectures: nextLectures,
    };
    return modules.length > 1 ? [base, ...modules.slice(1)] : [base];
  };

  const handleAddLecture = () => {
    const nextNumber = activeModule.lectures.length + 1;
    const newLecture: CourseLecture = {
      lectureId: generateId('lec'),
      title: `Lecture ${nextNumber}`,
      durationMinutes: 15,
      summary: '',
    };
    onChange(ensureModuleList([...activeModule.lectures, newLecture]));
    setEditingLectureId(newLecture.lectureId);
    setDraftTitle(newLecture.title);
    setDraftDuration('15');
    setDraftSummary('');
    setLectureError(undefined);
  };

  const handleStartEdit = (lecture: CourseLecture) => {
    setEditingLectureId(lecture.lectureId);
    setDraftTitle(lecture.title);
    setDraftDuration(lecture.durationMinutes ? String(lecture.durationMinutes) : '');
    setDraftSummary(lecture.summary ?? '');
    setLectureError(undefined);
  };

  const handleSaveEdit = (lectureId: string) => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setLectureError('Lecture title is required.');
      return;
    }
    const parsedDuration = draftDuration.trim() ? Number(draftDuration) : undefined;
    if (
      parsedDuration !== undefined &&
      (!Number.isFinite(parsedDuration) || parsedDuration < 1 || !Number.isInteger(parsedDuration))
    ) {
      setLectureError('Duration must be a whole number of minutes (at least 1).');
      return;
    }

    const updatedLectures = activeModule.lectures.map((lec) =>
      lec.lectureId === lectureId
        ? {
            ...lec,
            title: trimmed,
            durationMinutes: parsedDuration,
            summary: draftSummary.trim(),
          }
        : lec,
    );
    onChange(ensureModuleList(updatedLectures));
    setEditingLectureId(null);
    setLectureError(undefined);
  };

  const handleRemoveLecture = (lectureId: string) => {
    const nextLectures = activeModule.lectures.filter((lec) => lec.lectureId !== lectureId);
    onChange(ensureModuleList(nextLectures));
    if (editingLectureId === lectureId) {
      setEditingLectureId(null);
      setLectureError(undefined);
    }
  };

  const handleModuleTitleChange = (title: string) => {
    onChange(ensureModuleList(activeModule.lectures, title));
  };

  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex-1 min-w-[220px]">
          <InputField
            label="Primary Module Title"
            value={activeModule.title}
            onChange={(e) => handleModuleTitleChange(e.target.value)}
            placeholder="e.g., Module 1: Introduction"
          />
        </div>
        <div className="pt-0 sm:pt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={handleAddLecture}
            leftIcon={<MaterialIcon name="add" size={18} />}
          >
            Add Lecture
          </Button>
        </div>
      </div>

      {activeModule.lectures.length === 0 ? (
        <div className="p-md rounded bg-ice-blue border border-border-gray flex flex-col items-center justify-center text-center gap-xs">
          <MaterialIcon name="playlist_add" size={24} className="text-primary" />
          <p className="font-label text-label-lg text-navy">No lectures added yet</p>
          <p className="font-label text-label-sm text-slate">
            Click &quot;Add Lecture&quot; to create, edit, and organize lecture content.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-sm" aria-label="Course lectures">
          {activeModule.lectures.map((lecture, index) => {
            const isEditing = editingLectureId === lecture.lectureId;
            return (
              <li
                key={lecture.lectureId}
                className="p-md rounded border border-border-gray bg-ice-blue flex flex-col gap-sm"
              >
                {isEditing ? (
                  <div className="flex flex-col gap-sm">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-lg text-navy">
                        Editing Lecture {index + 1}
                      </span>
                      <span className="font-label text-label-sm text-medium-gray">
                        ID: {lecture.lectureId}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
                      <div className="sm:col-span-2">
                        <InputField
                          label="Lecture Title"
                          required
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          error={lectureError}
                          placeholder="Enter lecture title..."
                        />
                      </div>
                      <InputField
                        label="Duration (min)"
                        type="number"
                        min={1}
                        step={1}
                        value={draftDuration}
                        onChange={(e) => setDraftDuration(e.target.value)}
                        placeholder="15"
                      />
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label
                        htmlFor={`lec-summary-${lecture.lectureId}`}
                        className="font-label text-label-lg text-on-surface"
                      >
                        Lecture Summary
                      </label>
                      <textarea
                        id={`lec-summary-${lecture.lectureId}`}
                        rows={2}
                        value={draftSummary}
                        onChange={(e) => setDraftSummary(e.target.value)}
                        placeholder="Lecture notes or content summary..."
                        className="w-full px-md py-sm rounded bg-surface text-on-surface border border-border-gray font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-sm">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setEditingLectureId(null);
                          setLectureError(undefined);
                        }}
                      >
                        Cancel Edit
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => handleSaveEdit(lecture.lectureId)}
                      >
                        Save Lecture
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-sm">
                    <div className="flex flex-col gap-xs">
                      <div className="flex flex-wrap items-center gap-sm">
                        <span className="font-label text-label-sm font-semibold text-primary">
                          Lecture {index + 1}
                        </span>
                        <span className="font-label text-label-lg text-navy">{lecture.title}</span>
                        {lecture.durationMinutes ? (
                          <span className="font-label text-label-sm text-medium-gray">
                            ({lecture.durationMinutes} min)
                          </span>
                        ) : null}
                      </div>
                      {lecture.summary ? (
                        <p className="font-label text-label-sm text-slate">{lecture.summary}</p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-xs">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => handleStartEdit(lecture)}
                        leftIcon={<MaterialIcon name="edit" size={16} />}
                      >
                        Edit Lecture
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-error hover:bg-error-surface hover:text-on-error-surface"
                        onClick={() => handleRemoveLecture(lecture.lectureId)}
                        leftIcon={<MaterialIcon name="delete_outline" size={16} />}
                      >
                        Remove Lecture
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
