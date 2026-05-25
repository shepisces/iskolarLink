import React, {
  useEffect,
  useState,
  createContext,
  useContext,
  useCallback,
  type ReactNode,
} from 'react';
import { getApiToken } from '../lib/api';
import {
  User,
  Scholarship,
  Application,
  Announcement,
  Notification } from
'../types';
import { toast } from 'sonner';
import { sortAnnouncementsByNewest } from '../lib/announcements';
import { sortNotificationsByNewest } from '../lib/notifications';
import {
  apiDeleteAnnouncement,
  apiCreateAnnouncement,
  apiCreateApplication,
  apiCreateNotification,
  apiCreateScholarship,
  apiDeleteScholarship,
  apiListAnnouncements,
  apiListApplications,
  apiListNotifications,
  apiListScholarships,
  apiListUsers,
  apiMarkNotificationRead,
  apiUpdateApplicationStatus,
  apiUpdateAnnouncement,
  apiUpdateScholarship,
  apiUpdateUser
} from '../lib/api';
interface DataContextType {
  users: User[];
  scholarships: Scholarship[];
  refreshScholarships: () => Promise<void>;
  applications: Application[];
  announcements: Announcement[];
  refreshAnnouncements: () => Promise<void>;
  notifications: Notification[];
  refreshNotifications: () => Promise<void>;
  // Actions
  addApplication: (
  app: Omit<Application, 'id' | 'status' | 'submissionDate' | 'timeline'>)
  => Promise<void>;
  updateApplicationStatus: (
  id: string,
  status: Application['status'],
  note?: string,
  author?: string,
  rubric?: Application['rubricScore'])
  => Promise<Application>;
  addScholarship: (scholarship: Omit<Scholarship, 'id'>) => Promise<void>;
  updateScholarship: (id: string, scholarship: Partial<Scholarship>) => Promise<void>;
  deleteScholarship: (id: string, adminId?: string) => Promise<void>;
  addAnnouncement: (announcement: Omit<Announcement, 'id' | 'date'>) => Promise<void>;
  updateAnnouncement: (id: string, announcement: Omit<Announcement, 'id' | 'date' | 'authorId'>) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addNotification: (
  notification: Omit<Notification, 'id' | 'date' | 'read'>)
  => Promise<void>;
  updateUserProfile: (userId: string, profile: any) => Promise<void>;
  addUser: (user: Omit<User, 'id'>) => User;
  updateUser: (id: string, updates: Partial<User>) => Promise<void>;
}
const DataContext = createContext<DataContextType | undefined>(undefined);
export function DataProvider({ children }: {children: ReactNode;}) {
  const [users, setUsers] = useState<User[]>([]);
  const [scholarships, setScholarships] =
  useState<Scholarship[]>([]);
  const [applications, setApplications] =
  useState<Application[]>([]);
  const [announcements, setAnnouncements] =
  useState<Announcement[]>([]);
  const [notifications, setNotifications] =
  useState<Notification[]>([]);

  const hydrateAll = useCallback(async (cancelledRef?: { cancelled: boolean }) => {
    if (!getApiToken()) {
      setNotifications([]);
      return;
    }

    const [usersRes, scholarshipsRes, applicationsRes, announcementsRes, notificationsRes] =
      await Promise.allSettled([
        apiListUsers(),
        apiListScholarships(),
        apiListApplications(),
        apiListAnnouncements(),
        apiListNotifications(),
      ]);

    if (cancelledRef?.cancelled) return;

    if (usersRes.status === 'fulfilled') setUsers(usersRes.value as any);
    if (scholarshipsRes.status === 'fulfilled') {
      setScholarships(scholarshipsRes.value as any);
    }
    if (applicationsRes.status === 'fulfilled') {
      setApplications(applicationsRes.value as any);
    }
    if (announcementsRes.status === 'fulfilled') {
      setAnnouncements(
        sortAnnouncementsByNewest(announcementsRes.value as Announcement[])
      );
    }
    if (notificationsRes.status === 'fulfilled') {
      setNotifications(notificationsRes.value as Notification[]);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getApiToken()) {
      setNotifications([]);
      return;
    }
    try {
      const list = await apiListNotifications();
      setNotifications(list as Notification[]);
    } catch {
      // Keep existing list if refresh fails.
    }
  }, []);

  const refreshAnnouncements = useCallback(async () => {
    if (!getApiToken()) {
      return;
    }
    try {
      const list = await apiListAnnouncements();
      setAnnouncements(sortAnnouncementsByNewest(list as Announcement[]));
    } catch {
      // Keep existing list if refresh fails.
    }
  }, []);

  const refreshScholarships = useCallback(async () => {
    if (!getApiToken()) {
      return;
    }
    try {
      const list = await apiListScholarships();
      setScholarships(list as Scholarship[]);
    } catch {
      // Keep existing list if refresh fails (e.g. during background poll).
    }
  }, []);

  useEffect(() => {
    const state = { cancelled: false };

    const run = async () => {
      try {
        await hydrateAll(state);
      } catch {
        // Keep empty state if API is unavailable.
      }
    };

    void run();

    const onAuthChanged = () => {
      void hydrateAll(state);
    };
    window.addEventListener('iskolarlink:auth-changed', onAuthChanged);

    return () => {
      state.cancelled = true;
      window.removeEventListener('iskolarlink:auth-changed', onAuthChanged);
    };
  }, [hydrateAll]);
  const addApplication = async (
  appData: Omit<Application, 'id' | 'status' | 'submissionDate' | 'timeline'>) =>
  {
    const created = await apiCreateApplication({
      studentId: appData.studentId,
      scholarshipId: appData.scholarshipId,
      documents: appData.documents,
      answers: appData.answers
    });
    setApplications((prev) => [created as any, ...prev]);
    try {
      const fresh = await apiListApplications();
      setApplications(fresh as any);
    } catch {
      // Local state already includes the new application.
    }
    toast.success('Application submitted successfully!');
  };
  const updateApplicationStatus = async (
  id: string,
  status: Application['status'],
  note?: string,
  author?: string,
  rubric?: Application['rubricScore']) =>
  {
    const saved = await apiUpdateApplicationStatus({
      id,
      status,
      note,
      author,
      rubric
    });
    setApplications((prev) =>
    prev.map((app) => {
      if (app.id === id) {
        return saved as any;
      }
      return app;
    })
    );
    return saved as Application;
  };
  const addScholarship = async (scholarship: Omit<Scholarship, 'id'>) => {
    await apiCreateScholarship(scholarship as any);
    await refreshScholarships();
    toast.success('Scholarship created successfully');
  };
  const updateScholarship = async (id: string, updates: Partial<Scholarship>) => {
    await apiUpdateScholarship(id, updates as any);
    await refreshScholarships();
    if (updates.status === 'Closed') {
      setApplications((prev) =>
      prev.map((app) =>
      app.scholarshipId === id ?
      {
        ...app,
        grantDisbursement: undefined,
        grantTransactions: []
      } :
      app
      )
      );
    }
    toast.success('Scholarship updated successfully');
  };
  const deleteScholarship = async (id: string, adminId?: string) => {
    await apiDeleteScholarship(id, adminId);
    await refreshScholarships();
    setApplications((prev) =>
    prev.map((app) =>
    app.scholarshipId === id ?
    {
      ...app,
      grantDisbursement: undefined,
      grantTransactions: []
    } :
    app
    )
    );
    toast.success('Scholarship marked as ended');
  };
  const addAnnouncement = async (announcement: Omit<Announcement, 'id' | 'date'>) => {
    const { notify, message } = await apiCreateAnnouncement(announcement as any);
    await refreshAnnouncements();
    await refreshNotifications();
    const emailNote =
      notify?.notifications && notify.emailsQueued
        ? ' Email notifications are being sent in the background.'
        : '';
    toast.success(
      (message || 'Announcement posted successfully.') + emailNote
    );
  };
  const updateAnnouncement = async (
  id: string,
  announcement: Omit<Announcement, 'id' | 'date' | 'authorId'>) => {
    await apiUpdateAnnouncement({
      id,
      title: announcement.title,
      content: announcement.content,
      targetAudience: announcement.targetAudience,
      category: announcement.category,
      grantReleaseDate: announcement.grantReleaseDate || null
    });
    await refreshAnnouncements();
    toast.success('Announcement updated');
  };
  const deleteAnnouncement = async (id: string) => {
    await apiDeleteAnnouncement(id);
    await refreshAnnouncements();
    toast.success('Announcement deleted');
  };
  const markNotificationRead = async (id: string) => {
    await apiMarkNotificationRead(id);
    setNotifications((prev) =>
      sortNotificationsByNewest(
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                read: true
              }
            : n
        )
      )
    );
  };
  const addNotification = async (
  notification: Omit<Notification, 'id' | 'date' | 'read'>) =>
  {
    await apiCreateNotification(notification as any);
    await refreshNotifications();
  };
  const updateUserProfile = async (userId: string, profileUpdates: any) => {
    const current = users.find((u) => u.id === userId);
    if (!current) {
      throw new Error('User not found');
    }
    const mergedProfile = {
      ...(current.profile || {}),
      ...profileUpdates
    };
    const saved = await apiUpdateUser(userId, { profile: mergedProfile });
    setUsers((prev) => prev.map((u) => (u.id === userId ? (saved as any) : u)));
    toast.success('Profile updated successfully');
  };
  const addUser = (userData: Omit<User, 'id'>): User => {
    const newUser: User = {
      ...userData,
      id: `u${Date.now()}`
    };
    setUsers((prev) => [...prev, newUser]);
    return newUser;
  };
  const updateUser = async (id: string, updates: Partial<User>) => {
    const payload: { name?: string; avatar?: string | null; profile?: any } = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.avatar !== undefined) payload.avatar = updates.avatar ?? null;
    if ((updates as any).profile !== undefined) payload.profile = (updates as any).profile;
    const saved = await apiUpdateUser(id, payload);
    setUsers((prev) => prev.map((u) => (u.id === id ? (saved as any) : u)));
  };
  return (
    <DataContext.Provider
      value={{
        users,
        scholarships,
        refreshScholarships,
        applications,
        announcements,
        refreshAnnouncements,
        notifications,
        refreshNotifications,
        addApplication,
        updateApplicationStatus,
        addScholarship,
        updateScholarship,
        deleteScholarship,
        addAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        markNotificationRead,
        addNotification,
        updateUserProfile,
        addUser,
        updateUser
      }}>
      
      {children}
    </DataContext.Provider>);

}
export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};