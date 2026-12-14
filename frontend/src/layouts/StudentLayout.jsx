
import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";

import {
  getUnreadCount,
  getMyNotifications,
  markNotificationAsRead,
  markGroupNotificationsAsRead,
  deleteReadNotifications,
} from "../services/notificationService";

import { connectSocket } from "../services/socketService";

import { getMyGroups } from "../services/groupService";
import { Users, ChevronDown } from "lucide-react";

function StudentLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const showCourseSearch = location.pathname === "/student";

  const [search, setSearch] = useState("");

  const [userName] = useState(() => {
    const user = JSON.parse(localStorage.getItem("authUser") || "{}");
    return user.name || "Student";
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [groupsOpen, setGroupsOpen] = useState(false);

  const avatarLetter = userName.charAt(0).toUpperCase();

  // REAL-TIME NOTIFICATIONS
  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) return;

    const fetchUnreadCount = async () => {
      try {
        const result = await getUnreadCount();
        setUnreadCount(result.unreadCount || 0);
      } catch (error) {
        console.error("Failed to fetch unread count:", error);
      }
    };

    fetchUnreadCount();

    const socket = connectSocket(token);

    const handleNewNotification = () => {
      setUnreadCount((prev) => prev + 1);
    };

    socket.on("new-notification", handleNewNotification);

    return () => {
      socket.off("new-notification", handleNewNotification);
    };
  }, []);

  useEffect(() => {
  const fetchGroups = async () => {
    try {
      const response = await getMyGroups();
      setGroups(response.data || []);
    } catch (error) {
      console.error("Failed to load student groups:", error);
    }
  };

  fetchGroups();
    }, []);

  const handleNotificationClick = async () => {
    const isOpening = !notificationOpen;
    setNotificationOpen(isOpening);

    if (!isOpening) return;

    try {
      setNotificationLoading(true);

      const result = await getMyNotifications();
      setNotifications(result.data || []);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  const handleClearReadNotifications = async () => {
    const hasReadNotifications = notifications.some(
      (notification) => notification.isRead
    );

    if (!hasReadNotifications) return;

    try {
      setNotificationLoading(true);

      await deleteReadNotifications();

      const result = await getMyNotifications();
      setNotifications(result.data || []);
    } catch (error) {
      console.error("Failed to clear read notifications:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  const handleOpenNotification = async (notification) => {
    try {
      if (!notification.isRead) {
        await markNotificationAsRead(notification._id);

        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notification._id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      setNotificationOpen(false);

      navigate(`/student/groups/${notification.group._id}`);
    } catch (error) {
      console.error("Failed to open notification:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white">

      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col  bg-[#111114]/80 shadow-[8px_0_30px_rgba(0,0,0,0.25)] backdrop-blur-2xl lg:flex">

        <div className="flex h-20 items-center gap-3  px-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl font-bold">
            A
          </div>

          <span className="text-xl font-bold tracking-tight">
            AuraLearn <span className="text-violet-400">AI</span>
          </span>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Learning
          </p>

          <button
            onClick={() => navigate("/student")}
            className="w-full rounded-xl px-4 py-3 text-left text-sm text-gray-400 transition hover:bg-violet-500/10 hover:text-white"
          >
            ▦ Courses
          </button>

          <button
            onClick={() => navigate("/student/my-courses")}
            className="w-full rounded-xl px-4 py-3 text-left text-sm text-gray-400 transition hover:bg-violet-500/10 hover:text-white"
          >
            ▣ My Courses
          </button>

            {/* Groups */}
            <button
            onClick={() => navigate("/student/groups")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-300 transition hover:bg-white/5 hover:text-white"
            >
            <Users size={19} />
            Groups
            </button>
        </nav>

        <div className="border-t border-white/10 p-4">
          <a
            href="mailto:support@auralearn.com"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            ✉ Contact Us
          </a>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="min-h-screen lg:ml-64">

        {/* TOP NAVBAR */}
        <header className="sticky top-0 z-50  bg-[#111114]/75 shadow-lg shadow-black/20 backdrop-blur-2xl">

          {/* TOP ROW */}
          <div className="flex h-20 items-center justify-between gap-3 px-4 sm:px-7">

            {/* MOBILE LOGO */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600 font-bold">
                A
              </div>

              <span className="font-bold">
                AuraLearn <span className="text-violet-400">AI</span>
              </span>
            </div>

            {/* DESKTOP SEARCH */}
            {showCourseSearch && (
            <div className="mx-4 hidden max-w-xl flex-1 sm:block">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses, topics..."
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white shadow-inner outline-none backdrop-blur-xl transition placeholder:text-gray-500 focus:border-violet-500/60 focus:bg-white/10"
              />
            </div>
            )}
            

            {/* NOTIFICATIONS + PROFILE */}
            <div className="ml-auto flex shrink-0 items-center gap-3">

              {/* NOTIFICATIONS */}
              <div className="relative">
                <button
                  onClick={handleNotificationClick}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-xl transition hover:border-violet-500/40 hover:bg-violet-500/10"
                >
                  🔔

                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {notificationOpen && (
                  <div className="absolute right-0 top-14 z-50 w-80 overflow-hidden rounded-xl border border-white/10 bg-[#18181b]/95 shadow-2xl backdrop-blur-2xl sm:w-96">

                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <div>
                        <h3 className="font-semibold text-white">
                          Notifications
                        </h3>

                        <p className="mt-1 text-xs text-gray-400">
                          {unreadCount} unread messages
                        </p>
                      </div>

                      {notifications.some((item) => item.isRead) && (
                        <button
                          onClick={handleClearReadNotifications}
                          disabled={notificationLoading}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Clear Read
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notificationLoading ? (
                        <p className="p-5 text-center text-sm text-gray-400">
                          Loading notifications...
                        </p>
                      ) : notifications.length === 0 ? (
                        <p className="p-5 text-center text-sm text-gray-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((notification) => (
                          <button
                            key={notification._id}
                            onClick={() => handleOpenNotification(notification)}
                            className={`w-full border-b border-white/5 px-4 py-3 text-left transition hover:bg-white/5 ${
                              !notification.isRead ? "bg-violet-500/10" : ""
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
                                {notification.sender?.name?.charAt(0) || "U"}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-white">
                                  {notification.sender?.name || "Student"}
                                </p>

                                <p className="mt-1 truncate text-xs text-gray-400">
                                  {notification.message?.content || "Sent an image"}
                                </p>

                                <p className="mt-1 text-xs text-violet-400">
                                  {notification.group?.name || "Course Group"}
                                </p>
                              </div>

                              {!notification.isRead && (
                                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-violet-400" />
                              )}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* PROFILE */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 font-bold">
                    {avatarLetter}
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="text-sm font-semibold">{userName}</p>
                    <p className="text-xs text-gray-500">Student</p>
                  </div>

                  <span className="text-xs text-gray-400">⌄</span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-14 z-50 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#18181b]/95 p-2 shadow-2xl backdrop-blur-2xl">

                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/student/my-purchases");
                      }}
                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5"
                    >
                      My Purchases
                    </button>

                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/change-password");
                      }}
                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-gray-300 hover:bg-white/5"
                    >
                      Change Password
                    </button>

                    <div className="my-2 border-t border-white/10" />

                    <button
                      onClick={handleLogout}
                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* MOBILE SEARCH */}
          {showCourseSearch && (
        <div className="px-4 pb-3 sm:hidden">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses, topics..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500/60"
            />
          </div>
        )}
          

          {/* MOBILE NAVIGATION */}
          <div className="flex gap-2 border-t border-white/10 px-4 py-3 lg:hidden">
            <button
              onClick={() => navigate("/student")}
              className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-violet-500/10 hover:text-white"
            >
              Courses
            </button>

            <button
              onClick={() => navigate("/student/my-courses")}
              className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-violet-500/10 hover:text-white"
            >
              My Courses
            </button>
            <button
              onClick={() => navigate("/student/groups")}
              className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-violet-500/10 hover:text-white"
            >
              Groups
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="w-full max-w-none px-0 pt-4 pb-0">
          <Outlet context={{ search, setSearch, setUnreadCount }} />
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;
