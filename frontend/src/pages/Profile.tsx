import { RootState } from "../app/store";
import LoadingState from "../components/LoadingState";
import { useLogoutMutation } from "../app/api/authApi";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import imageCompression from "browser-image-compression";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUploadProfileImageMutation } from "../app/api/uploadApi";
import { clearUser, updateProfileImage } from "../app/features/userSlice";
import UserPosts from "../components/UserPosts";
import notificationsApi from "../app/api/notificationsApi";
import { User2 } from "lucide-react";

type UploadError = {
  data?: {
    message?: string;
  };
};

const Profile = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.user);

  const [copyStatus, setCopyStatus] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [uploadProfileImage, { isLoading, error }] =
    useUploadProfileImageMutation();

  const [Logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const handleFileUpload = useCallback(
    async (file: File) => {
      try {
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 720,
          useWebWorker: true,
        };

        const compressedFile = await imageCompression(file, options);

        const res = await uploadProfileImage({ file: compressedFile }).unwrap();

        if (user) {
          dispatch(updateProfileImage(res.profile));
        }
      } catch (error) {
        console.error(
          "Error uploading image in handleFileUpload:",
          error instanceof Error ? error.message : error
        );
        alert("مشکلی در آپلود تصویر پیش آمد");
      }
    },
    [dispatch, uploadProfileImage, user]
  );

  const handleLogout = async () => {
    const confirmation = window.confirm("برای خروج از حساب خود تایید کنید");
    if (confirmation) {
      try {
        await Logout().unwrap();
        dispatch(clearUser());
        dispatch(notificationsApi.util.resetApiState());
        navigate("/login");
      } catch (error) {
        console.error("Logout failed:", error);
        alert("خروج از حساب با مشکل مواجه شد");
      }
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  useEffect(() => {
    if (file) {
      handleFileUpload(file);
    }
  }, [file, handleFileUpload]);

  const handleCopyClick = async () => {
    if (!user?.phone) return;
    try {
      await navigator.clipboard.writeText(user.phone.toString());
      setCopyStatus(true);
      setTimeout(() => setCopyStatus(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  const userImage = user?.profileImage
    ? `http://localhost:4000/${user.profileImage}?t=${Date.now()}`
    : "";

  return (
    <>
      {error ? (
        <h1 className="text-2xl font-bold text-red-600 mb-6 text-center">
          {(error as UploadError)?.data?.message || "مشکلی پیش آمد"}
        </h1>
      ) : (
        <div className="flex items-center justify-center">
          {user ? (
            <div className="w-full max-w-full grid gap-6 m-3">
              {/* Profile Card */}
              <div className="bg-clip-padding backdrop-filter backdrop-blur-md bg-opacity-10 bg-gray-800 border border-gray-700 p-6  shadow-lg rounded-lg flex flex-col md:flex-row items-center md:items-start text-white">
                {/* Profile Image */}
                <input
                  type="file"
                  accept="image/*"
                  ref={fileRef}
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files && files.length > 0) setFile(files[0]);
                  }}
                  className="hidden"
                />
                {user.profileImage ? (
                  <img
                    src={userImage}
                    onClick={() => fileRef.current?.click()}
                    loading="lazy"
                    className="w-20 h-20 cursor-pointer rounded-full object-cover border-4 border-gray-500 mb-5 md:mb-0"
                    alt="Profile"
                  />
                ) : (
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="cursor-pointer w-20 h-20 flex items-center justify-center rounded-full bg-gray-700 border-4 border-gray-500"
                  >
                    <User2 />
                  </div>
                )}

                {/* User Info and Actions */}
                <div className="flex flex-col md:flex-row justify-between items-center w-full md:ml-4">
                  <div className="text-center md:text-left">
                    <h2 className="text-xl font-bold">{user.username}</h2>
                    <p className="text-gray-400 text-sm">{user.email}</p>
                    <div className="mt-2">
                      {user.phone && (
                        <a
                          href={`tel:${user.phone}`}
                          onClick={handleCopyClick}
                          className="text-yellow-500 hover:underline text-sm"
                        >
                          {user.phone}
                        </a>
                      )}
                      {copyStatus && (
                        <span className="text-green-400 text-sm mr-2">
                          کپی شد!
                        </span>
                      )}
                      <span className="mx-1 text-gray-400">|</span>
                      <NavLink
                        to="/edit-profile"
                        className="text-yellow-500 hover:underline text-sm"
                      >
                        ویرایش پروفایل
                      </NavLink>
                    </div>
                  </div>

                  {/* Sign Out Button */}
                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="bg-red-600 text-white py-2 px-4 mt-4 md:mt-0 rounded-md hover:bg-red-700 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoggingOut ? "در حال خروج..." : "خروج از حساب"}
                  </button>
                </div>
              </div>

              {/* User Posts Section */}
              <div className="w-full">
                <UserPosts />
              </div>
            </div>
          ) : (
            <p className="text-center text-gray-400 text-xl">
              اول ثبت نام کنید
            </p>
          )}
        </div>
      )}
    </>
  );
};

export default Profile;
