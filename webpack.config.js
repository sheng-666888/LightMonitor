const path = require('path');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    entry: './src/index.js',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction ? 'light-monitor.min.js' : 'light-monitor.js',
      library: {
        name: 'LightMonitor',
        type: 'umd',
        export: 'default'
      },
      globalObject: 'this',
      clean: true
    },
    module: {
      rules: [
        {
          test: /\.js$/,
          exclude: /node_modules/,
          use: {
            loader: 'babel-loader',
            options: {
              presets: [
                ['@babel/preset-env', {
                  targets: '> 0.25%, not dead',
                  modules: false
                }]
              ]
            }
          }
        }
      ]
    },
    resolve: {
      extensions: ['.js', '.json']
    },
    devtool: isProduction ? 'source-map' : 'eval-cheap-module-source-map',
    devServer: {
      static: './dist',
      port: 8080,
      hot: true,
      open: true
    },
    optimization: {
      minimize: isProduction
    }
  };
};
