// src/App.jsx
import { useState, useEffect, useRef } from 'react'
import { 
  FiWifi, FiWifiOff, FiBell, FiDownload, 
  FiRefreshCw, FiTrash2, FiCheck, FiPlus,
  FiSave, FiUpload, FiDatabase, FiSmartphone,
  FiSun, FiMoon, FiSettings, FiStar, FiZap,
  FiGrid, FiUser, FiClock, FiCalendar,
  FiBarChart2, FiLock, FiGlobe, FiCloud,
  FiChevronRight, FiBookmark, FiTarget
} from 'react-icons/fi'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [tasks, setTasks] = useState([])
  const [input, setInput] = useState('')
  const [installPrompt, setInstallPrompt] = useState(null)
  const [darkMode, setDarkMode] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)
  const [achievements, setAchievements] = useState([])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState({
    tasksCompleted: 0,
    tasksCreated: 0,
    syncCount: 0,
    offlineTime: 0
  })
  const inputRef = useRef(null)

  // ========== 1. Efeitos Iniciais ==========
  useEffect(() => {
    // Monitorar conexão
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine)
      showNotification(
        isOnline ? '🌐 Conectado à internet' : '📶 Modo offline ativado',
        isOnline ? 'success' : 'warning'
      )
    }

    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    // Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('✅ Service Worker registrado'))
        .catch(err => console.log('❌ Erro:', err))
    }

    // Prompt de instalação
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      setInstallPrompt(e)
      showNotification('📱 App pronto para instalação!', 'info')
    })

    // Carregar dados
    const savedTasks = localStorage.getItem('pwa-tasks')
    const savedCount = localStorage.getItem('pwa-count')
    const savedStats = localStorage.getItem('pwa-stats')
    
    if (savedTasks) setTasks(JSON.parse(savedTasks))
    if (savedCount) setCount(Number(savedCount))
    if (savedStats) setStats(JSON.parse(savedStats))

    // Verificar tema
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true)
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [])

  // ========== 2. Sistema de Notificações ==========
  const showNotification = (message, type = 'info') => {
    const notification = document.createElement('div')
    notification.className = `notification notification-${type}`
    notification.innerHTML = `
      <div class="notification-content">
        <div class="notification-icon">
          ${type === 'success' ? '✅' : type === 'warning' ? '⚠️' : type === 'error' ? '❌' : 'ℹ️'}
        </div>
        <div class="notification-message">${message}</div>
        <button class="notification-close">×</button>
      </div>
    `
    
    document.querySelector('.notifications-container').appendChild(notification)
    
    // Remover após 4 segundos
    setTimeout(() => notification.remove(), 4000)
    
    // Fechar ao clicar no botão
    notification.querySelector('.notification-close').onclick = () => notification.remove()
  }

  // ========== 3. Sistema de Conquistas ==========
  const unlockAchievement = (id, title, description) => {
    if (!achievements.find(a => a.id === id)) {
      const newAchievement = { id, title, description, date: new Date().toLocaleDateString() }
      const newAchievements = [...achievements, newAchievement]
      setAchievements(newAchievements)
      localStorage.setItem('pwa-achievements', JSON.stringify(newAchievements))
      
      // Mostrar notificação especial
      showNotification(`🏆 Conquista: ${title}`, 'success')
      
      // Confetti para conquistas importantes
      if (id === 'master' || id === 'legend') {
        setShowConfetti(true)
        setTimeout(() => setShowConfetti(false), 3000)
      }
    }
  }

  // ========== 4. Gerenciador de Tarefas ==========
  const addTask = () => {
    if (!input.trim()) {
      showNotification('Digite uma tarefa primeiro', 'warning')
      return
    }

    const newTask = {
      id: Date.now(),
      text: input,
      completed: false,
      createdAt: new Date().toISOString(),
      priority: 'medium',
      category: 'personal',
      syncPending: !isOnline
    }

    const newTasks = [newTask, ...tasks]
    setTasks(newTasks)
    localStorage.setItem('pwa-tasks', JSON.stringify(newTasks))
    
    // Atualizar estatísticas
    setStats(prev => ({
      ...prev,
      tasksCreated: prev.tasksCreated + 1
    }))
    
    // Conquista por quantidade de tarefas
    if (newTasks.length === 5) unlockAchievement('starter', 'Iniciante', 'Criou 5 tarefas')
    if (newTasks.length === 25) unlockAchievement('prolific', 'Prolífico', 'Criou 25 tarefas')
    
    showNotification(`✅ Tarefa adicionada: "${input}"`, 'success')
    setInput('')
    inputRef.current?.focus()
  }

  const toggleTask = (id) => {
    const updatedTasks = tasks.map(task => {
      if (task.id === id) {
        const completed = !task.completed
        
        if (completed) {
          setStats(prev => ({
            ...prev,
            tasksCompleted: prev.tasksCompleted + 1
          }))
          
          // Conquista por completar tarefas
          if (stats.tasksCompleted + 1 === 10) {
            unlockAchievement('completer', 'Finalizador', 'Completou 10 tarefas')
          }
        }
        
        return { ...task, completed, completedAt: completed ? new Date().toISOString() : undefined }
      }
      return task
    })
    
    setTasks(updatedTasks)
    localStorage.setItem('pwa-tasks', JSON.stringify(updatedTasks))
    
    const task = tasks.find(t => t.id === id)
    showNotification(
      task?.completed ? '↩️ Tarefa reaberta' : '🎯 Tarefa completada!',
      task?.completed ? 'info' : 'success'
    )
  }

  const deleteTask = (id) => {
    const updatedTasks = tasks.filter(task => task.id !== id)
    setTasks(updatedTasks)
    localStorage.setItem('pwa-tasks', JSON.stringify(updatedTasks))
    showNotification('🗑️ Tarefa removida', 'warning')
  }

  // ========== 5. Sistema de Contador ==========
  const increment = () => {
    const newCount = count + 1
    setCount(newCount)
    localStorage.setItem('pwa-count', newCount.toString())
    
    // Animação no contador
    const counterElement = document.querySelector('.counter-display')
    if (counterElement) {
      counterElement.classList.add('count-animation')
      setTimeout(() => counterElement.classList.remove('count-animation'), 300)
    }
    
    // Conquistas do contador
    if (newCount === 50) unlockAchievement('counter', 'Contador', 'Alcançou 50 cliques')
    if (newCount === 100) unlockAchievement('counter_pro', 'Contador Pro', 'Alcançou 100 cliques')
    
    showNotification(`🔢 Contador: ${newCount}`, 'info')
  }

  // ========== 6. Sincronização ==========
  const syncData = () => {
    if (!isOnline) {
      showNotification('Conecte-se à internet para sincronizar', 'warning')
      return
    }

    const pendingTasks = tasks.filter(t => t.syncPending)
    
    if (pendingTasks.length > 0) {
      // Animação de sincronização
      const syncIcon = document.querySelector('.sync-icon')
      if (syncIcon) {
        syncIcon.classList.add('rotating')
        setTimeout(() => syncIcon.classList.remove('rotating'), 1000)
      }
      
      const updatedTasks = tasks.map(task => ({
        ...task,
        syncPending: false
      }))
      
      setTasks(updatedTasks)
      localStorage.setItem('pwa-tasks', JSON.stringify(updatedTasks))
      
      setStats(prev => ({
        ...prev,
        syncCount: prev.syncCount + 1
      }))
      
      showNotification(`🔄 ${pendingTasks.length} tarefas sincronizadas`, 'success')
    } else {
      showNotification('✅ Tudo sincronizado', 'info')
    }
  }

  // ========== 7. Instalação do PWA ==========
  const installApp = async () => {
    if (!installPrompt) {
      showNotification('Aguarde o prompt de instalação', 'info')
      return
    }

    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    
    if (outcome === 'accepted') {
      showNotification('🎉 App instalado com sucesso!', 'success')
      setInstallPrompt(null)
      unlockAchievement('install', 'Instalador', 'Instalou o app no dispositivo')
    }
  }

  // ========== 8. Notificações Push ==========
  const requestNotifications = async () => {
    if (!('Notification' in window)) {
      showNotification('Navegador não suporta notificações', 'error')
      return
    }

    const permission = await Notification.requestPermission()
    
    if (permission === 'granted') {
      showNotification('🔔 Notificações ativadas!', 'success')
      
      // Notificação de teste
      new Notification('PWA Premium 🚀', {
        body: 'Notificações estão ativas! Você será alertado sobre atividades importantes.',
        icon: '/icon-192.png',
        badge: '/icon-64.png',
        vibrate: [200, 100, 200],
        tag: 'welcome'
      })
    } else {
      showNotification('Notificações desativadas', 'warning')
    }
  }

  // ========== 9. Alternar Tema ==========
  const toggleTheme = () => {
    setDarkMode(!darkMode)
    showNotification(
      darkMode ? '☀️ Tema claro ativado' : '🌙 Tema escuro ativado',
      'info'
    )
  }

  // ========== 10. Limpar Dados ==========
  const clearData = () => {
    if (window.confirm('Tem certeza que deseja limpar todos os dados?\nEsta ação não pode ser desfeita.')) {
      setTasks([])
      setCount(0)
      setAchievements([])
      localStorage.clear()
      showNotification('💥 Todos os dados foram limpos', 'error')
    }
  }

  // ========== 11. Exportar Dados ==========
  const exportData = () => {
    const data = {
      tasks,
      count,
      achievements,
      stats,
      exportDate: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pwa-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showNotification('💾 Backup criado com sucesso', 'success')
  }

  // ========== 12. Estatísticas ==========
  const completedTasks = tasks.filter(t => t.completed).length
  const pendingTasks = tasks.filter(t => !t.completed).length
  const highPriorityTasks = tasks.filter(t => t.priority === 'high').length

  // ========== 13. Render ==========
  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      {/* Container de Notificações */}
      <div className="notifications-container"></div>
      
      {/* Confetti */}
      {showConfetti && (
        <div className="confetti-container">
          {[...Array(100)].map((_, i) => (
            <div key={i} className="confetti"></div>
          ))}
        </div>
      )}
      
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="app-logo">
            <div className="logo-icon">🚀</div>
            <div className="logo-text">
              <h1>PWA Pro</h1>
              <span className="version">v2.0</span>
            </div>
          </div>
          
          <div className="connection-status">
            <div className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></div>
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <FiGrid /> Dashboard
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <FiTarget /> Tarefas
            <span className="nav-badge">{tasks.length}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <FiBarChart2 /> Analytics
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'achievements' ? 'active' : ''}`}
            onClick={() => setActiveTab('achievements')}
          >
            <FiStar /> Conquistas
            <span className="nav-badge">{achievements.length}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <FiSettings /> Configurações
          </button>
        </nav>
        
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar">👤</div>
            <div className="user-info">
              <strong>Usuário</strong>
              <small>Premium Member</small>
            </div>
          </div>
          
          <button className="theme-toggle-btn" onClick={toggleTheme}>
            {darkMode ? <FiSun /> : <FiMoon />}
          </button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="main-header">
          <div className="header-left">
            <h2 className="page-title">
              {activeTab === 'dashboard' && '📊 Dashboard'}
              {activeTab === 'tasks' && '🎯 Tarefas'}
              {activeTab === 'analytics' && '📈 Analytics'}
              {activeTab === 'achievements' && '🏆 Conquistas'}
              {activeTab === 'settings' && '⚙️ Configurações'}
            </h2>
            <p className="page-subtitle">
              {activeTab === 'dashboard' && 'Visão geral do seu PWA'}
              {activeTab === 'tasks' && 'Gerencie suas tarefas offline'}
              {activeTab === 'analytics' && 'Estatísticas e insights'}
              {activeTab === 'achievements' && 'Suas conquistas'}
              {activeTab === 'settings' && 'Configurações do app'}
            </p>
          </div>
          
          <div className="header-actions">
            {installPrompt && (
              <button className="install-btn" onClick={installApp}>
                <FiDownload /> Instalar App
              </button>
            )}
            
            <button className="sync-btn" onClick={syncData} disabled={!isOnline}>
              <FiRefreshCw className="sync-icon" /> Sincronizar
            </button>
          </div>
        </header>
        
        {/* Dashboard Content */}
        {activeTab === 'dashboard' && (
          <div className="dashboard-content">
            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="stat-card stat-primary">
                <div className="stat-icon">
                  <FiTarget />
                </div>
                <div className="stat-info">
                  <h3>{tasks.length}</h3>
                  <p>Tarefas Totais</p>
                </div>
                <div className="stat-trend">
                  <span>+{stats.tasksCreated}</span>
                  <small>este mês</small>
                </div>
              </div>
              
              <div className="stat-card stat-success">
                <div className="stat-icon">
                  <FiCheck />
                </div>
                <div className="stat-info">
                  <h3>{completedTasks}</h3>
                  <p>Completadas</p>
                </div>
                <div className="stat-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: tasks.length ? `${(completedTasks / tasks.length) * 100}%` : '0%' }}
                    ></div>
                  </div>
                  <small>{tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0}%</small>
                </div>
              </div>
              
              <div className="stat-card stat-warning">
                <div className="stat-icon">
                  <FiZap />
                </div>
                <div className="stat-info">
                  <h3>{pendingTasks}</h3>
                  <p>Pendentes</p>
                </div>
              </div>
              
              <div className="stat-card stat-info">
                <div className="stat-icon">
                  <FiCloud />
                </div>
                <div className="stat-info">
                  <h3>{stats.syncCount}</h3>
                  <p>Sincronizações</p>
                </div>
              </div>
            </div>
            
            {/* Quick Actions */}
            <div className="quick-actions">
              <h3>⚡ Ações Rápidas</h3>
              <div className="actions-grid">
                <button className="action-btn" onClick={requestNotifications}>
                  <FiBell /> Notificações
                </button>
                <button className="action-btn" onClick={exportData}>
                  <FiSave /> Backup
                </button>
                <button className="action-btn" onClick={() => inputRef.current?.focus()}>
                  <FiPlus /> Nova Tarefa
                </button>
                <button className="action-btn" onClick={clearData}>
                  <FiTrash2 /> Limpar
                </button>
              </div>
            </div>
            
            {/* Recent Tasks */}
            <div className="recent-tasks">
              <div className="section-header">
                <h3>📋 Tarefas Recentes</h3>
                <button className="view-all">Ver Todas <FiChevronRight /></button>
              </div>
              
              <div className="tasks-list">
                {tasks.slice(0, 5).map(task => (
                  <div key={task.id} className="task-card">
                    <div className="task-checkbox">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTask(task.id)}
                      />
                    </div>
                    <div className="task-content">
                      <div className="task-header">
                        <h4 className={task.completed ? 'completed' : ''}>{task.text}</h4>
                        <span className={`priority-badge priority-${task.priority}`}>
                          {task.priority}
                        </span>
                      </div>
                      <div className="task-footer">
                        <span className="task-date">
                          <FiCalendar /> {new Date(task.createdAt).toLocaleDateString()}
                        </span>
                        <button 
                          className="task-delete"
                          onClick={() => deleteTask(task.id)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                
                {tasks.length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">📝</div>
                    <p>Nenhuma tarefa ainda</p>
                    <button 
                      className="btn-primary" 
                      onClick={() => inputRef.current?.focus()}
                    >
                      Criar Primeira Tarefa
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* Tasks Content */}
        {activeTab === 'tasks' && (
          <div className="tasks-content">
            <div className="task-manager">
              <div className="task-input-section">
                <div className="input-group">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTask()}
                    placeholder="O que precisa ser feito?"
                    className="task-input"
                  />
                  <button className="add-task-btn" onClick={addTask}>
                    <FiPlus /> Adicionar
                  </button>
                </div>
                
                <div className="task-filters">
                  <button className="filter-btn active">Todas ({tasks.length})</button>
                  <button className="filter-btn">Pendentes ({pendingTasks})</button>
                  <button className="filter-btn">Completadas ({completedTasks})</button>
                </div>
              </div>
              
              <div className="tasks-container">
                {tasks.map(task => (
                  <div key={task.id} className="task-item">
                    <div className="task-main">
                      <div className="task-checkbox">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => toggleTask(task.id)}
                        />
                      </div>
                      <div className="task-details">
                        <div className="task-title">
                          <h4 className={task.completed ? 'completed' : ''}>{task.text}</h4>
                          {task.syncPending && (
                            <span className="sync-pending">
                              <FiCloud /> Pendente
                            </span>
                          )}
                        </div>
                        <div className="task-meta">
                          <span className="task-category">{task.category}</span>
                          <span className="task-date">
                            <FiClock /> {new Date(task.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="task-actions">
                      <button 
                        className="task-action-btn"
                        onClick={() => deleteTask(task.id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
                
                {tasks.length === 0 && (
                  <div className="empty-tasks">
                    <div className="empty-illustration">
                      <div className="illustration">📋</div>
                      <h3>Nenhuma tarefa encontrada</h3>
                      <p>Adicione sua primeira tarefa para começar</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Task Stats */}
            <div className="task-stats-sidebar">
              <div className="stats-card">
                <h4>📊 Estatísticas</h4>
                <div className="stats-list">
                  <div className="stat-item">
                    <span className="stat-label">Total</span>
                    <span className="stat-value">{tasks.length}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Completadas</span>
                    <span className="stat-value">{completedTasks}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Taxa</span>
                    <span className="stat-value">
                      {tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0}%
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Prioridade Alta</span>
                    <span className="stat-value">{highPriorityTasks}</span>
                  </div>
                </div>
              </div>
              
              <div className="productivity-card">
                <h4>🚀 Produtividade</h4>
                <div className="productivity-chart">
                  <div className="chart-bar" style={{ height: '80%' }}>
                    <span>Seg</span>
                  </div>
                  <div className="chart-bar" style={{ height: '60%' }}>
                    <span>Ter</span>
                  </div>
                  <div className="chart-bar" style={{ height: '90%' }}>
                    <span>Qua</span>
                  </div>
                  <div className="chart-bar" style={{ height: '70%' }}>
                    <span>Qui</span>
                  </div>
                  <div className="chart-bar" style={{ height: '85%' }}>
                    <span>Sex</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Achievements Content */}
        {activeTab === 'achievements' && (
          <div className="achievements-content">
            <div className="achievements-header">
              <div className="achievements-progress">
                <div className="progress-circle">
                  <div className="circle-background"></div>
                  <div 
                    className="circle-progress" 
                    style={{ 
                      background: `conic-gradient(var(--primary) ${(achievements.length / 10) * 360}deg, transparent 0deg)` 
                    }}
                  ></div>
                  <div className="circle-text">
                    <span>{achievements.length}</span>
                    <small>/10</small>
                  </div>
                </div>
                <div className="progress-info">
                  <h3>Conquistas</h3>
                  <p>{achievements.length} de 10 desbloqueadas</p>
                </div>
              </div>
            </div>
            
            <div className="achievements-grid">
              {achievements.map((achievement, index) => (
                <div key={achievement.id} className="achievement-card">
                  <div className="achievement-icon">
                    <FiStar />
                  </div>
                  <div className="achievement-details">
                    <h4>{achievement.title}</h4>
                    <p>{achievement.description}</p>
                    <span className="achievement-date">{achievement.date}</span>
                  </div>
                  <div className="achievement-badge">
                    #{index + 1}
                  </div>
                </div>
              ))}
              
              {/* Placeholder for locked achievements */}
              {Array.from({ length: 10 - achievements.length }).map((_, index) => (
                <div key={`locked-${index}`} className="achievement-card locked">
                  <div className="achievement-icon">
                    <FiLock />
                  </div>
                  <div className="achievement-details">
                    <h4>Conquista Secreta</h4>
                    <p>Complete desafios para desbloquear</p>
                    <span className="achievement-date">---</span>
                  </div>
                  <div className="achievement-badge">
                    ?
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Settings Content */}
        {activeTab === 'settings' && (
          <div className="settings-content">
            <div className="settings-section">
              <h3>⚙️ Configurações do App</h3>
              
              <div className="settings-list">
                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Tema</h4>
                    <p>Escolha entre tema claro ou escuro</p>
                  </div>
                  <div className="setting-control">
                    <button className="theme-switch" onClick={toggleTheme}>
                      {darkMode ? '🌙 Escuro' : '☀️ Claro'}
                      <span className="switch-toggle"></span>
                    </button>
                  </div>
                </div>
                
                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Notificações</h4>
                    <p>Receba alertas sobre atividades</p>
                  </div>
                  <div className="setting-control">
                    <button className="btn-secondary" onClick={requestNotifications}>
                      Ativar
                    </button>
                  </div>
                </div>
                
                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Backup de Dados</h4>
                    <p>Exporte seus dados para backup</p>
                  </div>
                  <div className="setting-control">
                    <button className="btn-secondary" onClick={exportData}>
                      Exportar
                    </button>
                  </div>
                </div>
                
                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Limpar Dados</h4>
                    <p>Remova todos os dados do app</p>
                  </div>
                  <div className="setting-control">
                    <button className="btn-danger" onClick={clearData}>
                      Limpar Tudo
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="settings-section">
              <h3>🔧 Informações Técnicas</h3>
              
              <div className="tech-info">
                <div className="info-item">
                  <span className="info-label">Service Worker</span>
                  <span className="info-value">{'serviceWorker' in navigator ? '✅ Ativo' : '❌ Não suportado'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Cache API</span>
                  <span className="info-value">{'caches' in window ? '✅ Disponível' : '❌ Não disponível'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Armazenamento</span>
                  <span className="info-value">LocalStorage</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Status da Rede</span>
                  <span className={`info-value ${isOnline ? 'online' : 'offline'}`}>
                    {isOnline ? '✅ Online' : '❌ Offline'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="settings-section">
              <h3>🚀 Sobre o PWA Pro</h3>
              <div className="about-content">
                <p>
                  Este é um Progressive Web App de alta qualidade que funciona perfeitamente sem backend.
                  Todos os dados são armazenados localmente no seu dispositivo.
                </p>
                <div className="feature-list">
                  <span>✅ Funciona offline</span>
                  <span>✅ Instalável</span>
                  <span>✅ Notificações</span>
                  <span>✅ Design responsivo</span>
                  <span>✅ 100% sem servidor</span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Footer */}
        <footer className="main-footer">
          <div className="footer-content">
            <div className="footer-left">
              <p>🚀 PWA Pro • v2.0 • {isOnline ? '✅ Online' : '📴 Offline'}</p>
            </div>
            <div className="footer-right">
              <span>Tarefas: {tasks.length}</span>
              <span>Conquistas: {achievements.length}</span>
              <span>Última sincronização: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </footer>
      </main>
      
      {/* Quick Counter Button */}
      <button className="floating-counter" onClick={increment}>
        <div className="counter-display">{count}</div>
        <span>Cliques</span>
      </button>
    </div>
  )
}

export default App