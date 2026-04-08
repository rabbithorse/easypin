import { useState } from 'react'
import {
  Card,
  Row,
  Col,
  List,
  Tree,
  Button,
  Tag,
  Space,
  Typography,
  Divider,
  message,
  Modal,
  Form,
  Input,
  Popconfirm,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SaveOutlined,
  UserOutlined,
  CrownOutlined,
  SafetyOutlined,
} from '@ant-design/icons'
import type { DataNode } from 'antd/es/tree'

const { Title, Text } = Typography

type RoleName = 'SUPER_ADMIN' | 'ADMIN' | 'REVIEWER' | 'AUDITOR'

interface Role {
  id: number
  name: RoleName
  displayName: string
  description: string
  memberCount: number
  permissions: string[]
  color: string
  icon: React.ReactNode
}

const ALL_PERMISSION_TREE: DataNode[] = [
  {
    title: '数据概览',
    key: 'dashboard',
    children: [
      { title: '查看KPI数据', key: 'dashboard:kpi:view' },
      { title: '查看预警列表', key: 'dashboard:alerts:view' },
      { title: '处理预警', key: 'dashboard:alerts:handle' },
    ],
  },
  {
    title: 'C端用户管理',
    key: 'users',
    children: [
      { title: '查看用户列表', key: 'users:list:view' },
      { title: '查看用户详情', key: 'users:detail:view' },
      { title: '审核残疾证', key: 'users:cert:review' },
      { title: '封禁/解封用户', key: 'users:ban' },
      { title: '导出用户数据', key: 'users:export' },
    ],
  },
  {
    title: 'B端企业管理',
    key: 'companies',
    children: [
      { title: '查看企业列表', key: 'companies:list:view' },
      { title: '查看企业详情', key: 'companies:detail:view' },
      { title: '审核企业资质', key: 'companies:audit' },
      { title: '调整诚信分', key: 'companies:integrity:adjust' },
    ],
  },
  {
    title: '职位管理',
    key: 'jobs',
    children: [
      { title: '查看职位列表', key: 'jobs:list:view' },
      { title: '审核职位', key: 'jobs:audit' },
      { title: '批量审核职位', key: 'jobs:audit:batch' },
      { title: '下线职位', key: 'jobs:offline' },
    ],
  },
  {
    title: '客服工单',
    key: 'tickets',
    children: [
      { title: '查看工单列表', key: 'tickets:list:view' },
      { title: '处理工单', key: 'tickets:handle' },
      { title: '关闭工单', key: 'tickets:close' },
    ],
  },
  {
    title: '内容管理',
    key: 'content',
    children: [
      { title: '管理政策内容', key: 'content:policy:manage' },
      { title: '管理FAQ', key: 'content:faq:manage' },
      { title: '配置推荐策略', key: 'content:recommend:manage' },
    ],
  },
  {
    title: '运营工具',
    key: 'ops',
    children: [
      { title: '残保金参数配置', key: 'ops:fund:manage' },
      { title: '消息推送', key: 'ops:message:manage' },
      { title: '查看合同', key: 'ops:contracts:view' },
    ],
  },
  {
    title: '系统管理',
    key: 'system',
    children: [
      { title: '角色权限管理', key: 'system:roles:manage' },
      { title: '数据字典管理', key: 'system:dict:manage' },
      { title: '查看审计日志', key: 'system:audit:view' },
    ],
  },
]

const ALL_PERMISSIONS = ALL_PERMISSION_TREE.flatMap((node) =>
  (node.children ?? []).map((c) => c.key as string)
)

const MOCK_ROLES: Role[] = [
  {
    id: 1,
    name: 'SUPER_ADMIN',
    displayName: '超级管理员',
    description: '拥有系统所有权限，可管理其他管理员账号',
    memberCount: 2,
    permissions: ALL_PERMISSIONS,
    color: '#f5222d',
    icon: <CrownOutlined />,
  },
  {
    id: 2,
    name: 'ADMIN',
    displayName: '普通管理员',
    description: '拥有大部分业务管理权限，不含系统配置权限',
    memberCount: 8,
    permissions: ALL_PERMISSIONS.filter((p) => !p.startsWith('system:roles') && !p.startsWith('ops:fund')),
    color: '#1677ff',
    icon: <SafetyOutlined />,
  },
  {
    id: 3,
    name: 'REVIEWER',
    displayName: '审核专员',
    description: '专注于用户、企业、职位的审核操作',
    memberCount: 15,
    permissions: [
      'dashboard:kpi:view',
      'users:list:view', 'users:detail:view', 'users:cert:review',
      'companies:list:view', 'companies:detail:view', 'companies:audit',
      'jobs:list:view', 'jobs:audit', 'jobs:audit:batch',
    ],
    color: '#52c41a',
    icon: <UserOutlined />,
  },
  {
    id: 4,
    name: 'AUDITOR',
    displayName: '合规审计员',
    description: '只读权限，可查看所有数据和审计日志',
    memberCount: 3,
    permissions: [
      'dashboard:kpi:view', 'dashboard:alerts:view',
      'users:list:view', 'users:detail:view',
      'companies:list:view', 'companies:detail:view',
      'jobs:list:view',
      'system:audit:view',
    ],
    color: '#722ed1',
    icon: <SafetyOutlined />,
  },
]

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>(MOCK_ROLES)
  const [selectedRole, setSelectedRole] = useState<Role>(MOCK_ROLES[0])
  const [checkedKeys, setCheckedKeys] = useState<string[]>(MOCK_ROLES[0].permissions)
  const [permsDirty, setPermsDirty] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editRole, setEditRole] = useState<Role | null>(null)
  const [form] = Form.useForm()

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role)
    setCheckedKeys(role.permissions)
    setPermsDirty(false)
  }

  const handlePermCheck = (checked: { checked: React.Key[]; halfChecked: React.Key[] } | React.Key[]) => {
    const keys = Array.isArray(checked) ? checked : checked.checked
    setCheckedKeys(keys as string[])
    setPermsDirty(true)
  }

  const handleSavePerms = () => {
    setRoles((prev) =>
      prev.map((r) =>
        r.id === selectedRole.id ? { ...r, permissions: checkedKeys } : r
      )
    )
    setSelectedRole((prev) => ({ ...prev, permissions: checkedKeys }))
    setPermsDirty(false)
    message.success(`已保存"${selectedRole.displayName}"的权限配置`)
  }

  const handleEditRole = (role: Role) => {
    setEditRole(role)
    form.setFieldsValue({ displayName: role.displayName, description: role.description })
    setEditModalOpen(true)
  }

  const handleDeleteRole = (id: number) => {
    setRoles((prev) => prev.filter((r) => r.id !== id))
    if (selectedRole.id === id) {
      const remaining = roles.filter((r) => r.id !== id)
      if (remaining.length > 0) handleRoleSelect(remaining[0])
    }
    message.success('角色已删除')
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>角色权限管理</Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditRole(null)
            form.resetFields()
            setEditModalOpen(true)
          }}
        >
          新增角色
        </Button>
      </div>

      <Row gutter={16}>
        {/* Role List */}
        <Col span={7}>
          <Card title="角色列表" bodyStyle={{ padding: 0 }}>
            <List
              dataSource={roles}
              renderItem={(role) => (
                <List.Item
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    background: selectedRole.id === role.id ? '#e6f4ff' : undefined,
                    borderLeft: selectedRole.id === role.id ? '3px solid #1677ff' : '3px solid transparent',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => handleRoleSelect(role)}
                  actions={[
                    <Button
                      key="edit"
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={(e) => { e.stopPropagation(); handleEditRole(role) }}
                    />,
                    role.name !== 'SUPER_ADMIN' ? (
                      <Popconfirm
                        key="del"
                        title="确认删除此角色？"
                        onConfirm={(e) => { e?.stopPropagation(); handleDeleteRole(role.id) }}
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </Popconfirm>
                    ) : <span key="del" />,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: role.color + '20',
                          color: role.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 16,
                        }}
                      >
                        {role.icon}
                      </div>
                    }
                    title={
                      <Space size={6}>
                        <span style={{ fontWeight: 500 }}>{role.displayName}</span>
                        <Tag color={role.color} style={{ margin: 0, fontSize: 11 }}>
                          {role.memberCount}人
                        </Tag>
                      </Space>
                    }
                    description={
                      <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                        {role.description}
                      </Text>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* Permission Tree */}
        <Col span={17}>
          <Card
            title={
              <Space>
                <span>权限配置</span>
                <Tag color={selectedRole.color}>{selectedRole.displayName}</Tag>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  已选 {checkedKeys.length} / {ALL_PERMISSIONS.length} 项权限
                </Text>
              </Space>
            }
            extra={
              permsDirty && (
                <Button
                  type="primary"
                  size="small"
                  icon={<SaveOutlined />}
                  onClick={handleSavePerms}
                >
                  保存权限
                </Button>
              )
            }
          >
            <Text type="secondary" style={{ display: 'block', marginBottom: 12, fontSize: 13 }}>
              {selectedRole.description}
            </Text>
            <Divider style={{ margin: '0 0 16px' }} />
            <Tree
              checkable
              checkedKeys={checkedKeys}
              onCheck={handlePermCheck}
              treeData={ALL_PERMISSION_TREE}
              defaultExpandAll
              selectable={false}
              style={{ fontSize: 14 }}
            />
          </Card>
        </Col>
      </Row>

      {/* Edit Role Modal */}
      <Modal
        title={editRole ? '编辑角色' : '新增角色'}
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={async () => {
          const values = await form.validateFields()
          if (editRole) {
            setRoles((prev) =>
              prev.map((r) =>
                r.id === editRole.id ? { ...r, ...values } : r
              )
            )
            if (selectedRole.id === editRole.id) {
              setSelectedRole((prev) => ({ ...prev, ...values }))
            }
            message.success('角色已更新')
          } else {
            const newRole: Role = {
              id: Date.now(),
              name: 'ADMIN',
              displayName: values.displayName,
              description: values.description,
              memberCount: 0,
              permissions: [],
              color: '#1677ff',
              icon: <UserOutlined />,
            }
            setRoles((prev) => [...prev, newRole])
            message.success('角色已创建，请配置权限')
          }
          setEditModalOpen(false)
        }}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="displayName"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="如：内容编辑员" />
          </Form.Item>
          <Form.Item
            name="description"
            label="角色描述"
            rules={[{ required: true, message: '请输入角色描述' }]}
          >
            <Input.TextArea rows={3} placeholder="描述此角色的职责和权限范围" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
