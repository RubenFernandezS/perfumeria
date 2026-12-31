using MySqlConnector;

namespace WS_EDU.Datas
{
    public class MySQLConfiguration
    {
        private readonly string _connectionString;

        public MySQLConfiguration(string connectionString)
        {
            _connectionString = connectionString;
        }

        public async Task<MySqlConnection> AbrirAsync()
        {
            var db = new MySqlConnection(_connectionString);
            await db.OpenAsync();
            return db;
        }
    }
}
