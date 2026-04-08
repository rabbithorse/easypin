import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { ProLayout, DefaultFooter } from '@ant-design/pro-components'
import { Avatar, Dropdown, Space, Tag } from 'antd'
import {
  DashboardOutlined,
  UserOutlined,
  BankOutlined,
  AuditOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  SettingOutlined,
  LogoutOutlined,
  BellOutlined,
  DollarOutlined,
  MessageOutlined,
  SafetyOutlined,
  BookOutlined,
  FileProtectOutlined,
  CustomerServiceOutlined,
  StarOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '@/store/authStore'

const menuItems = [
  {
    path: '/dashboard',
    name: '数据概览',
    icon: <DashboardOutlined />,
    children: [
      { path: '/dashboard', name: '核心指标', icon: <DashboardOutlined /> },
      { path: '/dashboard/alerts', name: '异常预警', icon: <WarningOutlined /> },
    ],
  },
  {
    path: '/users',
    name: 'C端用户管理',
    icon: <UserOutlined />,
  },
  {
    path: '/companies',
    name: 'B端企业管理',
    icon: <BankOutlined />,
  },
  {
    path: '/tickets',
    name: '客服工单',
    icon: <CustomerServiceOutlined />,
  },
  {
    path: '/jobs/audit',
    name: '职位审核',
    icon: <AuditOutlined />,
  },
  {
    path: '/content',
    name: '内容管理',
    icon: <FileTextOutlined />,
    children: [
      { path: '/content/policies', name: '政策内容', icon: <BookOutlined /> },
      { path: '/content/faq', name: 'FAQ管理', icon: <QuestionCircleOutlined /> },
      { path: '/content/recommend', name: '推荐策略', icon: <StarOutlined /> },
    ],
  },
  {
    path: '/ops',
    name: '运营工具',
    icon: <SettingOutlined />,
    children: [
      { path: '/ops/fund-params', name: '残保金参数', icon: <DollarOutlined /> },
      { path: '/ops/messages', name: '消息推送', icon: <MessageOutlined /> },
      { path: '/ops/contracts', name: '电子合同', icon: <FileProtectOutlined /> },
    ],
  },
  {
    path: '/system',
    name: '系统设置',
    icon: <SafetyOutlined />,
    children: [
      { path: '/system/roles', name: '权限角色', icon: <SafetyOutlined /> },
      { path: '/system/dict', name: '数据字典', icon: <BookOutlined /> },
      { path: '/system/audit-logs', name: '审计日志', icon: <FileTextOutlined /> },
    ],
  },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, clearAuth } = useAuthStore()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人信息',
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
    },
  ]

  return (
    <ProLayout
      title="EasyPin 管理后台"
      logo="https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg"
      layout="side"
      navTheme="dark"
      colorPrimary="#1677ff"
      fixSiderbar
      collapsed={collapsed}
      onCollapse={setCollapsed}
      location={{ pathname: location.pathname }}
      menuItemRender={(item, dom) => (
        <div onClick={() => item.path && navigate(item.path)}>{dom}</div>
      )}
      menuDataRender={() => menuItems}
      avatarProps={{
        src: user?.avatar,
        size: 'small',
        title: user?.nickname || user?.username || '管理员',
        render: (_, dom) => (
          <Dropdown
            menu={{
              items: userMenuItems,
              onClick: ({ key }) => {
                if (key === 'logout') handleLogout()
              },
            }}
          >
            {dom}
          </Dropdown>
        ),
      }}
      actionsRender={() => [
        <Space key="actions">
          <BellOutlined style={{ fontSize: 16, cursor: 'pointer', color: 'rgba(0,0,0,0.65)' }} />
          {user?.roles?.map((role) => (
            <Tag key={role} color="blue">{role}</Tag>
          ))}
        </Space>,
      ]}
      footerRender={() => (
        <DefaultFooter
          copyright="2025 EasyPin 残疾人求职平台"
          links={[]}
        />
      )}
    >
      <Outlet />
    </ProLayout>
  )
}
