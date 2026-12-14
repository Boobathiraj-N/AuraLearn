import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext  } from "react-router-dom";

import {
  getPublishedCourses,
  getMyCourses,
  enrollFreeCourse,
} from "../../services/courseService";
import { startRazorpayPayment } from "../../utils/razorpayPayment";
import { getSocket, connectSocket } from "../../services/socketService";
import {
  getUnreadCount,
  getMyNotifications,
  markNotificationAsRead,
  deleteReadNotifications,
} from "../../services/notificationService";

import {
  getPendingCourseFeedback,
  submitCourseFeedback,
} from "../../services/courseFeedbackService";


const categories = [
  "All",
  "Free",
  "Paid",
  "Web Development",
  "AI/ML",
  "Cyber Security",
  "Data Structure",
];

const CourseListing = () => {
  const navigate = useNavigate();
  const { search, setSearch } = useOutletContext();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [activeCategory, setActiveCategory] = useState("All");
  const [enrollingId, setEnrollingId] = useState(null);
  const [message, setMessage] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [enrolledIds, setEnrolledIds] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [pendingFeedbackCourses, setPendingFeedbackCourses] = useState([]);
  const [activeFeedbackCourse, setActiveFeedbackCourse] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackReview, setFeedbackReview] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackDismissed, setFeedbackDismissed] = useState(
    () => sessionStorage.getItem("feedbackDismissed") === "true"
  );

  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const userName = user.name || "Student";
  const avatarLetter = userName.charAt(0).toUpperCase();


useEffect(() => {
  const fetchCourses = async () => {
    try {
      const [courseData, enrolledData] = await Promise.all([
        getPublishedCourses(),
        getMyCourses(),
      ]);

      setCourses(courseData.courses || []);

      // Extract enrolled course IDs
      const ids = (enrolledData.courses || [])
        .map((item) => {
          return item.course?._id || item.course;
        })
        .filter(Boolean)
        .map(String);

      setEnrolledIds(ids);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to load courses"
      );
    } finally {
      setLoading(false);
    }
  };

  fetchCourses();
}, []);

// REAL-TIME NOTIFICATION LISTENER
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

  // Ensure socket connection exists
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
  const fetchPendingFeedback = async () => {
    try {
      const result = await getPendingCourseFeedback();

      setPendingFeedbackCourses(result.courses || []);

      if (result.courses?.length > 0) {
        setActiveFeedbackCourse(result.courses[0]);
      }
    } catch (error) {
      console.error("Failed to load pending feedback:", error);
    }
  };

  fetchPendingFeedback();
}, []);


  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        course.title?.toLowerCase().includes(searchText) ||
        course.description?.toLowerCase().includes(searchText) ||
        course.category?.toLowerCase().includes(searchText);

      const category = course.category?.toLowerCase() || "";

      const matchesCategory =
        activeCategory === "All" ||
        (activeCategory === "Free" && Number(course.price) === 0) ||
        (activeCategory === "Paid" && Number(course.price) > 0) ||
        (activeCategory === "Web Development" &&
          category.includes("web")) ||
        (activeCategory === "AI/ML" &&
          (category.includes("ai") || category.includes("machine"))) ||
        (activeCategory === "Cyber Security" &&
          category.includes("cyber")) ||
        (activeCategory === "Data Structure" &&
          (category.includes("data") || category.includes("dsa")));

      return matchesSearch && matchesCategory;
    });
  }, [courses, search, activeCategory]);


const handleSubmitFeedback = async () => {
  if (!feedbackRating || !activeFeedbackCourse) return;

  try {
    setFeedbackSubmitting(true);

    await submitCourseFeedback(activeFeedbackCourse._id, {
      rating: feedbackRating,
      review: feedbackReview,
    });

    const remainingCourses = pendingFeedbackCourses.filter(
      (course) => course._id !== activeFeedbackCourse._id
    );

    setPendingFeedbackCourses(remainingCourses);
    setActiveFeedbackCourse(remainingCourses[0] || null);

    setFeedbackRating(0);
    setFeedbackReview("");

    setMessage("Thank you for your feedback! ⭐");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to submit feedback."
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const handleEnroll = async (event, course) => {
    event.stopPropagation();
    setMessage("");

    try {
      setEnrollingId(course._id);

      if (Number(course.price) === 0) {
        // Free course enrollment
        const result = await enrollFreeCourse(course._id);

        setEnrolledIds((prev) => [
          ...new Set([...prev, String(course._id)]),
        ]);

        setMessage(result.message || "Successfully enrolled!");
      } else {
        // Paid course enrollment
        const result = await startRazorpayPayment(course._id);

        setEnrolledIds((prev) => [
          ...new Set([...prev, String(course._id)]),
        ]);

        setMessage(
          result.message ||
            "Payment successful! You are now enrolled."
        );
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Enrollment failed. Please try again."
      );
    } finally {
      setEnrollingId(null);
    }
  };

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

  const openCourse = (courseId) => {
    navigate(`/student/courses/${courseId}`);
  };

  const formatDuration = (duration) => {
    if (!duration) return "Self-paced";
    return typeof duration === "number"
      ? `${duration} hours`
      : duration;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-gray-300">
        Loading courses...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 text-red-400">
        {error}
      </div>
    );
  }

return (
  <div className="min-h-screen bg-[#09090b] text-white">
    {/* Course Listing Content */}
    <div className="w-full px-5 pt-0 pb-7 sm:px-8 sm:pt-1 lg:px-8">
    {/* Search */}


    {/* Hero Banner */}
    <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#30205b] via-[#211a3c] to-[#12121b] p-5 sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />

      <div className="relative max-w-2xl">
        <span className="rounded-full border border-violet-300/30 bg-violet-400/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
          YOUR LEARNING JOURNEY STARTS HERE
        </span>

        <h1 className="mt-6 text-2xl font-bold leading-tight sm:text-4xl">
          Build your skills.
          <br />
          <span className="text-violet-300">
            Shape your future.
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">
          Explore practical courses, learn from structured lessons,
          and move one step closer to your career goals.
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-xs text-gray-300 sm:text-sm">
          <a href="tel:+910000000000" className="hover:text-white">
            ☎ Contact Support
          </a>
          <a
            href="mailto:support@auralearn.com"
            className="hover:text-white"
          >
            ✉ support@auralearn.com
          </a>
        </div>
      </div>
    </section>

    {/* Course Filters */}
    <section className="mt-9">
      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-3">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition ${
              activeCategory === category
                ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                : "border border-white/10 bg-[#18181b] text-gray-400 hover:border-violet-500/40 hover:text-white"
            }`}
          >
            {category}
          </button>
        ))}
      </div>
    </section>

    {/* Feedback */}
    {message && (
      <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
        {message}
      </div>
    )}

    {/* Course Grid */}
    <section className="mt-2">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-gray-400">
          Showing{" "}
          <span className="font-semibold text-white">
            {filteredCourses.length}
          </span>{" "}
          courses
        </p>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#111114] py-20 text-center">
          <div className="text-4xl">⌕</div>
          <h3 className="mt-4 text-lg font-semibold">
            No courses found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Try another search or category.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}
            className="mt-5 rounded-lg bg-violet-600 px-5 py-2 text-sm font-medium hover:bg-violet-500"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => {
            const isFree = Number(course.price) === 0;
            const isEnrolled = enrolledIds.includes(String(course._id));

            return (
              <article
                key={course._id}
                onClick={() => openCourse(course._id)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-[#111114] transition duration-300 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-950/20"
              >
                {/* Thumbnail */}
                <div className="relative h-48 overflow-hidden bg-[#202027]">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-gray-600">
                      ◈
                    </div>
                  )}

                  <span
                    className={`absolute left-4 top-4 rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                      isFree
                        ? "bg-emerald-500 text-white"
                        : "bg-violet-600 text-white"
                    }`}
                  >
                    {isFree ? "FREE" : "PREMIUM"}
                  </span>

                  <span className="absolute bottom-4 right-4 rounded-md bg-black/70 px-3 py-1.5 text-xs text-white backdrop-blur">
                    ◷ {formatDuration(course.duration)}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-violet-400">
                      {course.category || "General"}
                    </span>

                    <span className="text-xs text-amber-400">
                      ★ {course.rating || "New"}
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-2 min-h-12 text-lg font-bold leading-6 text-white group-hover:text-violet-300">
                    {course.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-gray-500">
                    {course.description || "Explore this course and start learning new skills."}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-gray-500">
                        Course price
                      </p>
                      <p
                        className={`mt-1 text-lg font-bold ${
                          isFree ? "text-emerald-400" : "text-white"
                        }`}
                      >
                        {isFree ? "Free" : `₹${course.price}`}
                      </p>
                    </div>

                    <button
                      onClick={(event) => handleEnroll(event, course)}
                      disabled={
                        enrollingId === course._id || isEnrolled
                      }
                      className="rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {enrollingId === course._id
                        ? "Processing..."
                        : isEnrolled
                        ? "Enrolled"
                        : isFree
                        ? "Enroll Now"
                        : "Buy Now"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
      </div>
      
    {activeFeedbackCourse && !feedbackDismissed && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/80 p-4 backdrop-blur-md">
        <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-[#111827] via-[#15152f] to-[#0f172a] p-5 shadow-2xl shadow-indigo-950/50">

          {/* Decorative gradient */}
          <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-purple-600/20 blur-3xl" />

          <div className="relative">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
                  COURSE COMPLETED
                </span>

                <h2 className="text-xl font-bold text-white">
                  Amazing Work! 🎉
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  You've reached the finish line.
                </p>
              </div>

              <button
                onClick={() => {
                  sessionStorage.setItem("feedbackDismissed", "true");
                  setFeedbackDismissed(true);
                }}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mb-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Completed Course
              </p>
              <p className="mt-2 font-semibold text-white">
                {activeFeedbackCourse.title}
              </p>
            </div>

            <div className="mb-5 text-center">
              <p className="mb-4 text-sm font-medium text-gray-300">
                How was your learning experience?
              </p>

              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setFeedbackRating(star)}
                    className={`text-3xl transition duration-200 hover:scale-125 ${
                      feedbackRating >= star
                        ? "text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                        : "text-gray-600 hover:text-yellow-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <p className="mt-2 text-xs text-gray-500">
                {feedbackRating
                  ? `${feedbackRating} out of 5 stars`
                  : "Select your rating"}
              </p>
            </div>

            <textarea
              value={feedbackReview}
              onChange={(e) => setFeedbackReview(e.target.value)}
              placeholder="Tell us what you liked about this course..."
              maxLength={1000}
              rows={3}
              className="w-full resize-none rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />

            <button
              onClick={handleSubmitFeedback}
              disabled={!feedbackRating || feedbackSubmitting}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-900/30 transition hover:from-indigo-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {feedbackSubmitting ? "Submitting..." : "Submit Feedback →"}
            </button>

            <button
              onClick={() => {
                sessionStorage.setItem("feedbackDismissed", "true");
                setFeedbackDismissed(true);
              }}
              className="mt-3 w-full py-2 text-sm text-gray-500 transition hover:text-gray-300"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    )}
      </div>
    );
    };

export default CourseListing;