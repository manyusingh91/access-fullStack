// import React, { useEffect, useState } from "react";
// import { GiHamburgerMenu } from "react-icons/gi";
// import { MdManageSearch } from "react-icons/md";
// import { FiCopy } from "react-icons/fi";
// const Header = () => {
//   const [currentDate, setCurrentDate] = useState("");
//   const [currentTime, setCurrentTime] = useState("");

//   useEffect(() => {
//     const updateDateTime = () => {
//       const now = new Date();

//       setCurrentDate(
//         now.toLocaleDateString("en-IN", {
//           day: "2-digit",
//           month: "2-digit",
//           year: "numeric",
//         })
//       );

//       setCurrentTime(
//         now.toLocaleTimeString("en-IN", {
//           hour: "2-digit",
//           minute: "2-digit",
//           second: "2-digit",
//           hour12: true,
//         })
//       );
//     };

//     updateDateTime();

//     const interval = setInterval(updateDateTime, 1000);

//     return () => clearInterval(interval);
//   }, []);

//   return (
//   <div>
//       <nav
//       className="sticky  top-0 z-50 bg-white shadow-md"
//       role="navigation"
//       aria-label="Main navigation"
//     >
//       <div className="max-w-6xl mx-auto flex items-center justify-between py-3 px-4">

//         {/* Left Section */}
//         <div className="flex items-center gap-4">
//           <div className="rounded-b-lg">
//             <img
//               src="/anuLogo.png"
//               alt="Anu Worles Solutions logo"
//               className="w-16 h-16 object-contain"
//             />
//           </div>

//           <div>
//             <h4 className="text-3xl font-bold font-sans text-blue-800">
//               Anu Worles Solutions Pvt Ltd
//             </h4>
//           </div>
//         </div>

//         {/* Date & Time */}
//         <div className="text-right">
//           <p className="text-gray-600">
//             Date: <span className="font-semibold">{currentDate}</span>
//           </p>

//           <p className="text-gray-600">
//             Time: <span className="font-semibold">{currentTime}</span>
//           </p>
//         </div>

//       </div>
//     </nav>
    
//     <div className="bg-[#062F4F] rounded-t-2xl mt-2">
//         <h1 className="text-white font-bold  text-2xl text-center font-sans p-0.5">To Check U.I.D Status</h1>

//         {/* To The Top Menu Section */}
//          <div className="flex gap-10 pb-2 pt-2 pl-2   justify-center">
//              <GiHamburgerMenu  className="bg-yellow-200 text-4xl rounded-xl w-20 h-10 hover:cursor-pointer hover:bg-sky-300"/>
//             <MdManageSearch className="w-20 h-10 bg-yellow-200 text-4xl rounded-xl items-end justify-end hover:cursor-pointer hover:bg-sky-300" />
//             <div className="w-10 h-10 bg-yellow-200 rounded-full text-center pt-0.5 hover:cursor-pointer hover:bg-sky-300">
//                 <p className="text-2xl text-black font-bold">2</p>
//             </div>

//             <div className="w-20 h-10 bg-yellow-200 rounded-2xl text-center  pt-0.5 hover:cursor-pointer hover:bg-sky-300" >
//                 <h6 className="text-2xl text-black font-bold">2D</h6>
//             </div>

//             <div className="bg-yellow-200 rounded-2xl text-center  px-3  hover:cursor-pointer hover:bg-sky-300">
//                 <img src="3dviewer.png" alt="3D View Image"  width={40}/>
//             </div>
             
//              <div className="flex gap-0.5 bg-yellow-200 rounded-2xl text-center  px-3  hover:cursor-pointer hover:bg-sky-300 pt-2 font-bold ">
//                 <h1>IR</h1>
//                 <p className="pt-0">view</p>
//              </div>

//              <div className="flex gap-0.5 bg-yellow-200 rounded-2xl text-center  px-3  hover:cursor-pointer hover:bg-sky-300 pt-2 font-bold ">
//                 <h1>PT</h1>
//              </div>
            
//             <FiCopy className="bg-yellow-200 text-2xl p-1 rounded-xl w-20 h-10 hover:cursor-pointer hover:bg-sky-300" />
             
//              <div className=" hover:cursor-pointer hover:bg-black px-3 hover:rounded-xl" >
//                 <img src="download.png" alt="download image" width={35}  />
//              </div>
          
//             <div className=" hover:cursor-pointer hover:bg-black px-3 hover:rounded-xl" >
//                 <img src="pdfdownload.png" alt="download image" width={35}  />
//              </div>

//          </div>
//     </div>

//   </div>
//   );
// };

// export default Header;