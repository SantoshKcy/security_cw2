import { Button } from '@/components/common/ui/button';
import { cn } from '@/lib/utils';
import { CarFront, Info, ListOrdered, ListPlus, SlidersHorizontal, Tags, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FaArrowLeft, FaArrowRight, FaBoxes, FaCar, FaChevronDown, FaChevronRight, FaClipboardList, FaCog, FaHome, FaListAlt, FaPlusCircle, FaTags, FaThList, FaUser } from 'react-icons/fa';
import { useLocation, useNavigate } from 'react-router-dom';

const menuItems = [
    {
        title: 'Dashboard',
        icon: FaHome,
        path: '/admin/dashboard',
    },
    {
        title: 'Products',
        icon: FaBoxes,
        subMenu: [
            { title: 'All Products', icon: FaListAlt, path: '/admin/product/all-products' },
            { title: 'Add Product', icon: FaPlusCircle, path: '/admin/product/add-product' },
        ],
    },
    {
        title: 'Categories',
        icon: Tags,
        subMenu: [
            { title: 'All Categories', icon: FaThList, path: '/admin/category/all-categories' },
            { title: 'Add Category', icon: ListPlus, path: '/admin/category/add-category' },
        ],
    },
    {
        title: 'Subcategories',
        icon: SlidersHorizontal,
        subMenu: [
            { title: 'All Subcategories', icon: ListOrdered, path: '/admin/subcategory/all-subcategories' },
            { title: 'Add Subcategory', icon: FaPlusCircle, path: '/admin/subcategory/add-subcategory' },
        ],
    },
    {
        title: 'Brands',
        icon: FaTags,
        subMenu: [
            { title: 'All Brands', icon: FaListAlt, path: '/admin/brand/all-brands' },
            { title: 'Add Brand', icon: FaPlusCircle, path: '/admin/brand/add-brand' },
        ],
    },
   
    // {
    //     title: 'Car Models',
    //     icon: CarFront,
    //     subMenu: [
    //         { title: 'All Models', icon: FaCar, path: '/admin/model/all-models' },
    //         { title: 'Add Model', icon: FaPlusCircle, path: '/admin/model/add-model' },
    //     ],
    // },
    {
        title: 'Orders',
        icon: FaClipboardList,
        path: '/admin/total-orders',
    },
    { title: 'Support', icon: Info, path: '/admin/support' },
    { title: 'Users', icon: FaUser, path: '/admin/users' },
    { title: 'Setting', icon: FaCog, path: '/admin/setting' },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [openSubMenu, setOpenSubMenu] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedSubMenu, setSelectedSubMenu] = useState(null);

  useEffect(() => {
    const path = location.pathname;
    const foundItem = menuItems.find((item, index) => item.path === path || item.subMenu?.some(subItem => subItem.path === path));

    if (foundItem) {
      setSelectedItem(menuItems.indexOf(foundItem));
      const foundSubMenu = foundItem.subMenu?.find((subItem, subIndex) => subItem.path === path);
      if (foundSubMenu) {
        setSelectedSubMenu(foundItem.subMenu.indexOf(foundSubMenu));
      }
    }
  }, [location]);

  const toggleSubMenu = (index) => {
    setOpenSubMenu(openSubMenu === index ? null : index);
  };

  const handleItemClick = (index, path) => {
    setSelectedItem(index);
    setSelectedSubMenu(null);
    toggleSubMenu(index);
    if (path) navigate(path);
  };

  const handleSubMenuClick = (index, subIndex, path) => {
    setSelectedSubMenu(subIndex);
    setSelectedItem(index);
    if (path) navigate(path);
  };

  return (
    <div className={cn('fixed h-screen bg-white text-black font-inter flex flex-col border-r border-gray-200', { 'w-64': !collapsed, 'w-20': collapsed })}>
      <div className="flex items-center justify-between p-4">
        {!collapsed && <span className="text-lg font-semibold text-[#1C69D3]">Admin Panel</span>}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="text-[#1C69D3] hover:text-[#1557B0] hover:bg-gray-100 transition"
        >
          {collapsed ? <FaArrowRight /> : <FaArrowLeft />}
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {menuItems.map((item, index) => (
          <div key={index}>
            <Button
              variant="ghost"
              className={cn('w-full flex items-center justify-between p-3', {
                'text-[#1C69D3] bg-gray-100': selectedItem === index,
                'text-gray-700 bg-transparent': selectedItem !== index,
                'hover:text-[#1C69D3] hover:bg-gray-100': true,
              })}
              onClick={() => handleItemClick(index, item.path)}
            >
              <div className="flex items-center">
                <item.icon className={cn('text-xl mr-3', { 'text-[#1C69D3]': selectedItem === index, 'text-gray-700': selectedItem !== index })} />
                {!collapsed && <span>{item.title}</span>}
              </div>
              {!collapsed && item.subMenu && (
                <span>
                  {openSubMenu === index ? <FaChevronDown className="text-[#1C69D3]" /> : <FaChevronRight className="text-gray-700" />}
                </span>
              )}
            </Button>
            {item.subMenu && openSubMenu === index && (
              <div className="ml-6 border-l border-gray-200">
                {item.subMenu.map((subItem, subIndex) => (
                  <Button
                    key={subIndex}
                    variant="ghost"
                    className={cn('w-full flex items-center justify-start p-2', {
                      'text-[#1C69D3] bg-gray-100': selectedSubMenu === subIndex && selectedItem === index,
                      'text-gray-700 bg-transparent': selectedSubMenu !== subIndex || selectedItem !== index,
                      'hover:text-[#1C69D3] hover:bg-gray-100': true,
                    })}
                    onClick={() => handleSubMenuClick(index, subIndex, subItem.path)}
                  >
                    <subItem.icon className={cn('text-xl mr-3', { 'text-[#1C69D3]': selectedSubMenu === subIndex && selectedItem === index, 'text-gray-700': selectedSubMenu !== subIndex || selectedItem !== index })} />
                    {!collapsed && <span>{subItem.title}</span>}
                  </Button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
