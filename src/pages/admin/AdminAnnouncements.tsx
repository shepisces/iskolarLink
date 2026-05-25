import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Send,
  Calendar,
  User as UserIcon,
  GraduationCap,
  Globe,
  Pencil,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, Input, Textarea, Badge } from '../../components/ui';
import { Modal } from '../../components/ui/Modal';
import { SCHOLARSHIP_PROGRAMS } from '../../lib/programs';
import {
  ANNOUNCEMENT_AUDIENCE_ALL_BENEFICIARIES,
  ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS,
  getAnnouncementAudienceLabel,
  sortAnnouncementsByNewest
} from '../../lib/announcements';

const ANNOUNCEMENT_POLL_MS = 8000;

function categoryLabel(category: 'general' | 'grant-release'): string {
  return category === 'grant-release'
    ? 'Grant Release Schedule'
    : 'General Update';
}

export function AdminAnnouncements() {
  const {
    announcements,
    scholarships,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    refreshAnnouncements
  } = useData();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<string>(ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS);
  const [category, setCategory] = useState<'general' | 'grant-release'>('general');
  const [grantReleaseDate, setGrantReleaseDate] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    void refreshAnnouncements();

    const intervalId = window.setInterval(() => {
      void refreshAnnouncements();
    }, ANNOUNCEMENT_POLL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshAnnouncements();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refreshAnnouncements]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setAudience(ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS);
    setCategory('general');
    setGrantReleaseDate('');
    setEditingId(null);
  };

  const buildPayload = () => ({
    title: title.trim(),
    content: content.trim(),
    authorId: user?.id || 'a1',
    targetAudience: audience,
    category,
    grantReleaseDate:
      category === 'grant-release' && grantReleaseDate
        ? new Date(grantReleaseDate).toISOString()
        : undefined
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim() || !content.trim()) return;
    if (category === 'grant-release' && !grantReleaseDate) {
      toast.error('Grant release date is required.');
      return;
    }

    if (editingId) {
      void submitEdit();
      return;
    }

    setIsConfirmOpen(true);
  };

  const submitEdit = async () => {
    if (isSubmitting || !editingId) return;
    setIsSubmitting(true);
    try {
      await updateAnnouncement(editingId, {
        title: title.trim(),
        content: content.trim(),
        targetAudience: audience,
        category,
        grantReleaseDate:
          category === 'grant-release' && grantReleaseDate
            ? new Date(grantReleaseDate).toISOString()
            : undefined
      });
      resetForm();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to update announcement.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmPost = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await addAnnouncement(buildPayload());
      resetForm();
      setIsConfirmOpen(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to post announcement.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const sortedAnnouncements = sortAnnouncementsByNewest(announcements);

  const getAudienceLabel = (target: string) => {
    if (
      target === ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS ||
      target === ANNOUNCEMENT_AUDIENCE_ALL_BENEFICIARIES
    ) {
      return getAnnouncementAudienceLabel(target, scholarships);
    }
    const program = SCHOLARSHIP_PROGRAMS.find((p) => p.key === target);
    if (program) return program.label;
    return getAnnouncementAudienceLabel(target, scholarships);
  };

  const startEdit = (id: string) => {
    const ann = announcements.find((a) => a.id === id);
    if (!ann) return;
    setEditingId(ann.id);
    setTitle(ann.title);
    setContent(ann.content);
    setAudience(ann.targetAudience || ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS);
    setCategory(ann.category || 'general');
    setGrantReleaseDate(
      ann.grantReleaseDate
        ? new Date(ann.grantReleaseDate).toISOString().split('T')[0]
        : ''
    );
  };

  const openDelete = (id: string) => {
    setDeletingId(id);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await deleteAnnouncement(deletingId);
      if (editingId === deletingId) {
        resetForm();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete announcement.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
      setIsDeleteOpen(false);
      setDeletingId(null);
    }
  };

  const formDisabled = isSubmitting;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
        <p className="text-gray-600 mt-1">
          Post updates targeted to all applicants or to a specific scholarship's
          applicants.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1 h-fit">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-sky-600" />{' '}
            {editingId ? 'Edit Announcement' : 'New Announcement'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Application period extended..."
              required
              disabled={formDisabled}
            />

            <Textarea
              label="Content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              placeholder="Write your announcement here..."
              required
              disabled={formDisabled}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Announcement Type
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'general' | 'grant-release')
                }
                disabled={formDisabled}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50">
                <option value="general">General Update</option>
                <option value="grant-release">Grant Release Schedule</option>
              </select>
            </div>

            {category === 'grant-release' && (
              <Input
                label="Next Grant Release Date"
                type="date"
                value={grantReleaseDate}
                onChange={(e) => setGrantReleaseDate(e.target.value)}
                required
                disabled={formDisabled}
              />
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Audience
              </label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                disabled={formDisabled}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50">
                <option value={ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS}>
                  All Students
                </option>
                <option value={ANNOUNCEMENT_AUDIENCE_ALL_BENEFICIARIES}>
                  All Beneficiaries
                </option>
                {SCHOLARSHIP_PROGRAMS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label} (beneficiaries)
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1.5">
                {audience === ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS
                  ? 'Visible to every registered student account. All students will receive an in-app notification and email.'
                  : audience === ANNOUNCEMENT_AUDIENCE_ALL_BENEFICIARIES
                    ? 'Visible to students with at least one approved scholarship application. They will receive an email at their signup address.'
                    : 'Visible to approved beneficiaries in this program only. They will receive an email at their signup address.'}
              </p>
            </div>
            <div className="flex gap-2">
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={formDisabled}
                  onClick={resetForm}>
                  Cancel Edit
                </Button>
              )}
              <Button
                type="submit"
                className="flex-1 gap-2"
                disabled={formDisabled}
                isLoading={isSubmitting && !isConfirmOpen}>
                <Send className="w-4 h-4" />{' '}
                {editingId
                  ? isSubmitting
                    ? 'Saving...'
                    : 'Save Changes'
                  : isSubmitting
                    ? 'Posting...'
                    : 'Post Announcement'}
              </Button>
            </div>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-semibold text-gray-900">
            Recent Announcements ({sortedAnnouncements.length})
          </h2>
          {sortedAnnouncements.length === 0 ? (
            <Card className="p-12 text-center text-gray-500">
              No announcements yet.
            </Card>
          ) : (
            sortedAnnouncements.map((a) => {
              const isAllStudents =
                a.targetAudience === ANNOUNCEMENT_AUDIENCE_ALL_STUDENTS;
              const isAllBeneficiaries =
                a.targetAudience === ANNOUNCEMENT_AUDIENCE_ALL_BENEFICIARIES;
              const isGrantRelease = a.category === 'grant-release';
              return (
                <Card key={a.id} className="p-6">
                  <div className="flex justify-between items-start mb-3 gap-4">
                    <h3 className="font-semibold text-gray-900">{a.title}</h3>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          isGrantRelease
                            ? 'warning'
                            : isAllStudents || isAllBeneficiaries
                              ? 'info'
                              : 'success'
                        }>
                        <span className="flex items-center gap-1">
                          {isAllStudents || isAllBeneficiaries ? (
                            <Globe className="w-3 h-3" />
                          ) : (
                            <GraduationCap className="w-3 h-3" />
                          )}
                          {getAudienceLabel(a.targetAudience)}
                        </span>
                      </Badge>
                      <button
                        type="button"
                        onClick={() => startEdit(a.id)}
                        disabled={formDisabled}
                        className="p-1.5 text-gray-500 hover:text-sky-700 hover:bg-sky-50 rounded disabled:opacity-50">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDelete(a.id)}
                        disabled={formDisabled}
                        className="p-1.5 text-gray-500 hover:text-red-700 hover:bg-red-50 rounded disabled:opacity-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4 whitespace-pre-wrap">
                    {a.content}
                  </p>
                  {a.category === 'grant-release' && a.grantReleaseDate && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 inline-block mb-3">
                      Next release:{' '}
                      {new Date(a.grantReleaseDate).toLocaleDateString()}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-500 pt-3 border-t border-gray-100">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(a.date).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <UserIcon className="w-3.5 h-3.5" />
                      Admin
                    </span>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <Modal
        isOpen={isConfirmOpen}
        onClose={() => {
          if (!isSubmitting) setIsConfirmOpen(false);
        }}
        title="Confirm Announcement"
        maxWidth="max-w-md">
        <p className="text-sm text-gray-600 mb-4">
          Are you sure you want to post this announcement?
        </p>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-2 text-sm mb-6">
          <p>
            <span className="font-medium text-gray-900">Title:</span>{' '}
            {title.trim()}
          </p>
          <p>
            <span className="font-medium text-gray-900">Announcement type:</span>{' '}
            {categoryLabel(category)}
          </p>
          <p>
            <span className="font-medium text-gray-900">Target audience:</span>{' '}
            {getAudienceLabel(audience)}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={isSubmitting}
            onClick={() => setIsConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            onClick={() => void confirmPost()}>
            {isSubmitting ? 'Posting...' : 'Confirm Post'}
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={isDeleteOpen}
        onClose={() => {
          if (!isSubmitting) setIsDeleteOpen(false);
        }}
        title="Delete Announcement"
        maxWidth="max-w-md">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to delete this announcement?
        </p>
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={isSubmitting}
            onClick={() => setIsDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            onClick={() => void confirmDelete()}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
