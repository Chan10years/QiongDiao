using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;
using System.Drawing;

internal static class Launcher
{
    private static Process server;
    private static readonly object LogLock = new object();
    private static string logPath;
    private const string Url = "http://127.0.0.1:43821";

    [STAThread]
    private static int Main(string[] args)
    {
        bool smoke = Array.IndexOf(args, "--smoke-test") >= 0;
        bool created;
        using (var mutex = new Mutex(true, @"Local\QiongDiaoDesktop", out created))
        {
            if (!created) { if (!smoke) OpenBrowser(); return 2; }
            string root = AppDomain.CurrentDomain.BaseDirectory;
            string data = Environment.GetEnvironmentVariable("QIONGDIAO_DATA_DIR");
            if (String.IsNullOrEmpty(data))
                data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "QiongDiao");
            try
            {
                Directory.CreateDirectory(data);
                logPath = Path.Combine(data, "desktop.log");
                // Refuse occupied ports instead of accidentally opening a different local service.
                var listener = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 43821);
                listener.Start();
                listener.Stop();
                var info = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "\"desktop.cjs\"");
                info.WorkingDirectory = Path.Combine(root, "app");
                info.UseShellExecute = false;
                info.CreateNoWindow = true;
                info.RedirectStandardOutput = true;
                info.RedirectStandardError = true;
                info.EnvironmentVariables["QIONGDIAO_DATA_DIR"] = Path.GetFullPath(data);
                server = new Process { StartInfo = info };
                server.OutputDataReceived += (_, e) => Log(e.Data);
                server.ErrorDataReceived += (_, e) => Log(e.Data);
                server.Start();
                server.BeginOutputReadLine();
                server.BeginErrorReadLine();
                if (smoke)
                {
                    WaitUntilReady();
                    using (var client = new WebClient())
                    {
                        if (!client.DownloadString(Url).Contains("<html"))
                            throw new Exception("Homepage did not return HTML.");
                    }
                    Log("DESKTOP_SMOKE_PASS");
                    return 0;
                }
                Application.EnableVisualStyles();
                var form = new Form { Text = "琼调 · 本地运行", ClientSize = new Size(430, 190),
                    StartPosition = FormStartPosition.CenterScreen, FormBorderStyle = FormBorderStyle.FixedDialog,
                    MaximizeBox = false };
                var label = new Label { Text = "正在启动琼调，请稍候…", Left = 24, Top = 24, Width = 390, Height = 55 };
                var open = new Button { Text = "打开琼调", Left = 24, Top = 90, Width = 115, Enabled = false };
                var exit = new Button { Text = "退出程序", Left = 155, Top = 90, Width = 115 };
                open.Click += (_, e) => OpenBrowser();
                exit.Click += (_, e) => form.Close();
                form.Controls.AddRange(new Control[] { label, open, exit,
                    new Label { Text = "关闭此窗口将停止服务；体验记录自动保留。", Left = 24, Top = 145, Width = 390 } });
                form.Shown += async (_, e) => {
                    try {
                        await System.Threading.Tasks.Task.Run((Action)WaitUntilReady);
                        if (form.IsDisposed) return;
                        label.Text = "琼调正在本机运行。\n" + Url;
                        open.Enabled = true;
                        OpenBrowser();
                    } catch (Exception error) {
                        if (!form.IsDisposed) { MessageBox.Show(error.Message + "\n日志：" + logPath, "琼调启动失败"); form.Close(); }
                    }
                };
                var timer = new System.Windows.Forms.Timer { Interval = 2000 };
                timer.Tick += (_, e) => {
                    if (server.HasExited) {
                        timer.Stop();
                        MessageBox.Show("本地服务已停止，请重新启动程序。\n日志：" + logPath, "琼调");
                        form.Close();
                    }
                };
                timer.Start();
                Application.Run(form);
                timer.Dispose();
                return 0;
            }
            catch (Exception error)
            {
                Log(error.ToString());
                if (!smoke) MessageBox.Show("启动失败：" + error.Message + "\n日志：" + logPath, "琼调");
                return 1;
            }
            finally
            {
                if (server != null) {
                    if (!server.HasExited) { server.Kill(); server.WaitForExit(5000); }
                    server.Dispose();
                }
            }
        }
    }

    private static void WaitUntilReady()
    {
        for (int i = 0; i < 120; i++)
        {
            if (server.HasExited) throw new Exception("服务启动失败，请查看日志。");
            try {
                var request = (HttpWebRequest)WebRequest.Create(Url + "/api/health");
                request.Proxy = null;
                request.Timeout = 1000;
                using (var response = (HttpWebResponse)request.GetResponse())
                    if (response.StatusCode == HttpStatusCode.OK) return;
            } catch (WebException) { }
            Thread.Sleep(500);
        }
        throw new Exception("启动超时，请查看日志。");
    }

    private static void OpenBrowser()
    {
        Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
    }

    private static void Log(string text)
    {
        if (text == null || logPath == null) return;
        lock (LogLock) { try { File.AppendAllText(logPath, text + Environment.NewLine); } catch (IOException) { } }
    }
}
